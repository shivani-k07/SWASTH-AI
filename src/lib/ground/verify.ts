import type { History } from "@/lib/extract/schema";

export type GroundedFieldExtra = {
  grounded: boolean;
  match_score: number;
  matched_span: string;
  remapped: boolean;
  review_note?: string;
};

export type GroundingStats = { totalQuotes: number; grounded: number; remapped: number; failed: number };

export type GroundedHistory = History & {
  _grounding?: Record<string, GroundedFieldExtra>;
};

function normalize(s: string): string {
  let t = s.normalize("NFC");
  t = t.toLowerCase().trim();
  t = t.replace(/\s+/g, " ");
  // strip punctuation: ! ? . , ; : " ' ( ) ।  - etc plus Devanagari danda
  t = t.replace(/[!?.,;:"'()\[\]{}।—–-]/g, "");
  // collapse spaces again
  t = t.replace(/\s+/g, " ").trim();
  return t;
}

function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
  return dp[m][n];
}

function similarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - levenshtein(a, b) / maxLen;
}

type QuoteCheck = { grounded: boolean; match_score: number; matched_span: string; remapped: boolean };

function containsQuote(transcript: string, quote: string): QuoteCheck {
  const nt = normalize(transcript);
  const nq = normalize(quote);
  if (!nq) return { grounded: false, match_score: 0, matched_span: "", remapped: false };
  // Exact normalized substring
  if (nt.includes(nq)) {
    // recover actual matched span from raw transcript (approx via normalized index -> raw slice fallback to quote)
    return { grounded: true, match_score: 1, matched_span: quote, remapped: false };
  }
  // Token-window fuzzy
  const tTokens = nt.split(" ").filter(Boolean);
  const qTokens = nq.split(" ").filter(Boolean);
  if (qTokens.length === 0) return { grounded: false, match_score: 0, matched_span: "", remapped: false };
  let bestScore = 0;
  let bestWindow = "";
  // map normalized token windows back to raw transcript approximation: join window tokens as matched_span
  for (let i = 0; i <= tTokens.length - qTokens.length; i++) {
    const windowTokens = tTokens.slice(i, i + qTokens.length);
    const windowStr = windowTokens.join(" ");
    const score = similarity(nq, windowStr);
    if (score > bestScore) {
      bestScore = score;
      bestWindow = windowStr;
    }
    // also try window +-1 token for ASR insertions
    if (qTokens.length > 2) {
      for (const delta of [-1, 1]) {
        const w2 = tTokens.slice(i, i + qTokens.length + delta);
        if (w2.length === 0) continue;
        const s2 = similarity(nq, w2.join(" "));
        if (s2 > bestScore) { bestScore = s2; bestWindow = w2.join(" "); }
      }
    }
  }
  if (bestScore >= 0.82) {
    // Remap: find bestWindow in normalized transcript and try to locate in raw transcript
    // For demo, return window as matched_span (truthful enough for highlight)
    return { grounded: true, match_score: bestScore, matched_span: bestWindow, remapped: true };
  }
  return { grounded: false, match_score: bestScore, matched_span: "", remapped: false };
}

function applyToHistory(transcript: string, history: History): { history: History; perField: Record<string, GroundedFieldExtra>; stats: GroundingStats } {
  const perField: Record<string, GroundedFieldExtra> = {};
  let total = 0, grounded = 0, remapped = 0, failed = 0;

  function check(fieldId: string, quote: string | null): GroundedFieldExtra | null {
    if (quote === null || quote === undefined) return null;
    // Empty string quotes are treated as "field not mentioned" — not a quote to verify
    if (quote === "") return null;
    total++;
    const ck = containsQuote(transcript, quote);
    if (ck.grounded) grounded++; else failed++;
    if (ck.remapped) remapped++;
    const extra: GroundedFieldExtra = {
      grounded: ck.grounded,
      match_score: ck.match_score,
      matched_span: ck.matched_span || quote,
      remapped: ck.remapped,
      review_note: ck.grounded ? undefined : "Quote not found in transcript — verify manually.",
    };
    perField[fieldId] = extra;
    return extra;
  }

  // We mutate confidence for ungrounded fields
  const next: History = JSON.parse(JSON.stringify(history)) as History;

  next.complaints.forEach((c, i) => {
    const q1 = check(`complaints[${i}].verbatim_quote`, c.verbatim_quote);
    const q2 = check(`complaints[${i}].duration_quote`, c.duration_quote);
    const q3 = check(`complaints[${i}].severity_quote`, c.severity_quote);
    const q4 = check(`complaints[${i}].pattern_quote`, c.pattern_quote);
    const q5 = check(`complaints[${i}].onset_quote`, c.onset_quote);
    if (q1 && !q1.grounded) c.confidence = "low";
    // pattern/onset etc. also downgrade if their quote fails but main complaint remains
    if ((q2 && !q2.grounded) || (q3 && !q3.grounded) || (q4 && !q4.grounded) || (q5 && !q5.grounded)) {
      if (c.confidence !== "low") c.confidence = "low";
    }
  });
  next.associated_symptoms.forEach((a, i) => {
    const q = check(`associated_symptoms[${i}].verbatim_quote`, a.verbatim_quote);
    if (q && !q.grounded) a.confidence = "low";
  });
  next.medications.forEach((m, i) => {
    const q = check(`medications[${i}].verbatim_quote`, m.verbatim_quote);
    if (q && !q.grounded) m.confidence = "low";
  });
  next.allergies.items.forEach((al, i) => {
    check(`allergies.items[${i}].verbatim_quote`, al.verbatim_quote);
  });
  if (next.past_history_quote !== null) check("past_history_quote", next.past_history_quote);
  next.red_flags.forEach((r, i) => {
    check(`red_flags[${i}].verbatim_quote`, r.verbatim_quote);
  });
  next.unmapped_important_quotes.forEach((q, i) => {
    check(`unmapped_important_quotes[${i}]`, q);
  });

  return { history: next, perField, stats: { totalQuotes: total, grounded, remapped, failed } };
}

export function groundHistory(transcript: string, history: History): { history: History & { _grounding: Record<string, GroundedFieldExtra> }; stats: GroundingStats } {
  const { history: h, perField, stats } = applyToHistory(transcript, history);
  const withGrounding = h as History & { _grounding: Record<string, GroundedFieldExtra> };
  withGrounding._grounding = perField;
  return { history: withGrounding, stats };
}

// Self-test for groundtest script (5 canned assertions)
export function selfTest(): { name: string; pass: boolean; detail: string }[] {
  const results: { name: string; pass: boolean; detail: string }[] = [];

  const T = "Teen din se pet mein jalan hai, raat ko zyada hoti hai, aur chakkar bhi aate hain.";

  // 1. exact match
  {
    const ck = containsQuote(T, "pet mein jalan hai");
    results.push({ name: "exact match", pass: ck.grounded && ck.match_score === 1, detail: ck.grounded ? "grounded:true exact" : `failed score=${ck.match_score}` });
  }
  // 2. punctuation noise
  {
    const ck = containsQuote(T, "pet mein jalan hai,");
    results.push({ name: "punctuation noise", pass: ck.grounded, detail: ck.grounded ? `grounded with punctuation stripped score=${ck.match_score}` : "failed" });
  }
  // 3. fuzzy remap (minor typo -> within 0.82 threshold, ASR spacing)
  {
    const ck = containsQuote(T, "pet mein jalan he");
    results.push({ name: "fuzzy remap", pass: ck.grounded && ck.match_score >= 0.82, detail: ck.grounded ? `score=${ck.match_score.toFixed(2)} span=${ck.matched_span} remapped=${ck.remapped}` : "failed" });
  }
  // 4. missing quote
  {
    const ck = containsQuote(T, "sir dard");
    results.push({ name: "missing quote flagged", pass: !ck.grounded, detail: !ck.grounded ? "correctly failed" : "incorrectly grounded" });
  }
  // 5. Devanagari normalization (NFC + punctuation)
  {
    const devT = "म्हारे पेट मांय जलण होवै है। रात रे वक्त घणो होवै है।";
    const ck = containsQuote(devT, "पेट मांय जलण होवै है");
    results.push({ name: "Devanagari normalization", pass: ck.grounded, detail: ck.grounded ? "grounded" : `failed score=${ck.match_score}` });
  }

  return results;
}
