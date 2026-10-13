// Marwari/Rajasthani -> Hindi/English glosses injected into the LLM prompt
// Does NOT replace transcript quotes (verbatim stays original)
export const MARWARI_LEXICON: Record<string, string> = {
  "घणो": "बहुत (a lot)",
  "घाणो": "बहुत (a lot)",
  "होवै": "होता है (happens)",
  "होवै है": "होता है",
  "चावै": "चाहिए (needs)",
  "दुखणो": "दर्द (pain)",
  "दुखै": "दर्द है",
  "जलण": "जलन (burning)",
  "आवट": "आना (comes)",
  "छांटी": "थोड़ी (a little)",
  "मांय": "में (in)",
  "मै": "में (in)",
  "रो": "का/के/की (of)",
  "रा": "का/के/की (of)",
  "री": "का/के/की (of)",
  "करवै": "करता है",
  "लीवै": "लेता है",
  "खावै": "खाता है",
  "ठंडक": "राहत (relief)",
  "भरमावट": "चक्कर (dizziness)",
  "उलटी आवट": "उलटी आती है (vomiting)",
  "पेट मांय": "पेट में (in the belly)",
  // Roman variants / short gloss for Hinglish-Marwari mix
  "ghano": "बहुत (a lot) — ghano",
  "ghana": "बहुत (a lot)",
  "yaad koni": "याद नहीं (don't remember)",
  "koni": "नहीं (no)",
};

// also used by prompt builder if needed
export function buildMarwariGlossHint(transcript: string): string {
  const lower = transcript.toLowerCase();
  const hits: string[] = [];
  for (const [k, v] of Object.entries(MARWARI_LEXICON)) {
    if (lower.includes(k.toLowerCase())) hits.push(`"${k}" → ${v}`);
  }
  if (hits.length === 0) return "";
  return `Marwari/Rajasthani glossary present in transcript: ${hits.join("; ")}.`;
}
