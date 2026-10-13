"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConsentGate } from "@/components/consent-gate";
import { Recorder } from "@/components/recorder";
import { TranscriptPanel } from "@/components/transcript-panel";
import { HistoryReview } from "@/components/history-review";
import { DemoModeBar } from "@/components/demo-mode-bar";
import { LanguageBadges } from "@/components/language-badges";
import { TwoNotesCompare } from "@/components/two-notes-compare";
import { AuditLog } from "@/components/audit-log";
import { DEMO_PATIENTS } from "@/lib/demo/patients";
import type { History } from "@/lib/extract/schema";
import type { ReviewLogEntry } from "@/lib/store";

type Stage = "consent" | "studio" | "saved";
type Mode = "live" | "demo";
type Step = "record" | "review" | "draft" | "saved";
type GroundedHistory = History & { _grounding?: Record<string, { grounded: boolean; remapped?: boolean; review_note?: string }> };
type Stats = { totalQuotes: number; grounded: number; remapped: number; failed: number };

const SESSION_FLAG = "swasth-session-active";
const TIMEOUT_MS = 15000;

async function fetchWithTimeout(url: string, init: RequestInit, ms = TIMEOUT_MS) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") {
      throw new Error(`No answer in ${ms / 1000} seconds. Check the connection and try again.`);
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

function greeting(d = new Date()) {
  const h = d.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function Page() {
  const [stage, setStage] = useState<Stage>("consent");
  const [patientToken, setPatientToken] = useState("");
  const [mode, setMode] = useState<Mode>("live");
  const [hello, setHello] = useState("Welcome");

  const [lang, setLang] = useState("auto");
  const [transcript, setTranscript] = useState("");
  const [transcriptMode, setTranscriptMode] = useState("Waiting for the patient");
  const [history, setHistory] = useState<GroundedHistory | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [sttMeta, setSttMeta] = useState<{ provider?: string; latencyMs?: number } | null>(null);
  const [extractLatency, setExtractLatency] = useState<number | null>(null);
  const [provider, setProvider] = useState<string>("—");

  const [reviewState, setReviewState] = useState<Record<string, { state: "unreviewed" | "accepted" | "removed"; editedValue?: string }>>({});
  const [hoveredQuote, setHoveredQuote] = useState<string | null>(null);
  const [audit, setAudit] = useState<ReviewLogEntry[]>([]);

  const [loadingExtract, setLoadingExtract] = useState(false);
  const [loadingSTT, setLoadingSTT] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(true);
  const [interrupted, setInterrupted] = useState(false);

  const recogRef = useRef<unknown>(null);
  const extractRef = useRef(false);
  const saveRef = useRef(false);
  const busy = loadingExtract || loadingSTT;

  const step: Step = useMemo(() => {
    if (stage === "saved") return "saved";
    if (history) return "draft";
    if (transcript.trim()) return "review";
    return "record";
  }, [stage, history, transcript]);

  const appendAudit = useCallback((actor: ReviewLogEntry["actor"], action: string, detail?: string) => {
    setAudit((a) => [...a, { at: new Date().toISOString(), actor, action, detail, patientToken }]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patientToken]);

  function initReviewState(h: GroundedHistory) {
    const rs: Record<string, { state: "unreviewed" | "accepted" | "removed" }> = {};
    h.complaints.forEach((_, i) => (rs[`complaint-${i}`] = { state: "unreviewed" }));
    h.associated_symptoms.forEach((_, i) => (rs[`assoc-${i}`] = { state: "unreviewed" }));
    h.medications.forEach((_, i) => (rs[`med-${i}`] = { state: "unreviewed" }));
    h.allergies.items.forEach((_, i) => (rs[`allergy-${i}`] = { state: "unreviewed" }));
    h.red_flags.forEach((_, i) => (rs[`redflag-${i}`] = { state: "unreviewed" }));
    (h.unmapped_important_quotes ?? []).forEach((_, i) => (rs[`unmapped-${i}`] = { state: "unreviewed" }));
    if (h.past_history_en) rs["past_history"] = { state: "unreviewed" };
    setReviewState(rs);
  }

  async function doExtract(t: string) {
    if (extractRef.current) return;
    const trimmed = t.trim();
    if (!trimmed) {
      setError("There is nothing to read yet. Record the patient, type the words, or pick a demo patient.");
      return;
    }
    extractRef.current = true;
    setLoadingExtract(true);
    setError(null);
    try {
      const res = await fetchWithTimeout("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: trimmed }),
      });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error ?? "The model returned something we could not read. Try again.");
      const h = json.history as GroundedHistory;
      setHistory(h);
      setStats(json.stats ?? null);
      setExtractLatency(json.latencyMs ?? 0);
      setProvider(json.provider ?? "demo");
      initReviewState(h);
      appendAudit("AI", "extracted", `${h.complaints.length} complaints via ${json.provider}`);
      setShowCompare(true);
      try {
        const sres = await fetchWithTimeout("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientToken, transcript: trimmed, history: h, stats: json.stats }),
        });
        const sjson = await sres.json();
        if (sjson.ok) {
          setSessionId(sjson.session.id as string);
          setAudit(sjson.session.reviewLog as ReviewLogEntry[]);
        }
      } catch {
        // A failed session draft must not throw away the doctor's work.
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      extractRef.current = false;
      setLoadingExtract(false);
    }
  }

  async function handleWavReady(wav: Blob) {
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    setAudioUrl(URL.createObjectURL(wav));
    setTranscriptMode("Transcribing…");
    setLoadingSTT(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("audio", wav, "audio.wav");
      const res = await fetchWithTimeout("/api/transcribe", { method: "POST", body: fd }, 25000);
      const json = await res.json();
      if (json.ok && json.transcript) {
        setTranscript(json.transcript as string);
        setTranscriptMode(`Live transcript — ${json.provider}`);
        setSttMeta({ provider: json.provider, latencyMs: json.latencyMs });
        setProvider(json.provider as string);
        appendAudit("AI", "transcribed", `via ${json.provider} ${(json.latencyMs / 1000).toFixed(1)}s`);
        await doExtract(json.transcript as string);
      } else {
        setError(`${json.error ?? "The speech engines did not answer."} You can still type the patient's words below, or use a demo patient.`);
        setTranscriptMode("Nothing transcribed");
      }
    } catch (e) {
      setError((e as Error).message);
      setTranscriptMode("Nothing transcribed");
    } finally {
      setLoadingSTT(false);
    }
  }

  function startWebSpeech() {
    const w = window as unknown as { webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown };
    const SR = w.webkitSpeechRecognition ?? w.SpeechRecognition;
    if (!SR) {
      setError("This browser has no built-in speech recognition. Use the Speak button, type the words, or pick a demo patient.");
      return;
    }
    const Rec = SR as new () => { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onerror: ((e: { error: string }) => void) | null };
    const r = new Rec();
    try { r.lang = lang === "auto" ? "hi-IN" : lang; } catch {}
    r.interimResults = false;
    r.continuous = false;
    r.onresult = (e) => {
      const t = (e.results?.[0]?.[0] as unknown as { transcript: string })?.transcript ?? "";
      if (t) {
        setTranscript(t);
        setTranscriptMode("Browser speech recognition");
        appendAudit("AI", "webspeech_transcribed");
        doExtract(t);
      }
    };
    r.onerror = (e) => setError(`Browser speech recognition failed (${e.error}). Use the Speak button or type the words.`);
    r.start();
    recogRef.current = r;
    setError(null);
  }

  function pickDemo(id: string) {
    if (extractRef.current) return;
    const p = DEMO_PATIENTS.find((x) => x.id === id);
    if (!p) return;
    setTranscript(p.transcript);
    setTranscriptMode("Demo patient — instant");
    setSttMeta({ provider: "demo", latencyMs: 0 });
    setError(null);
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    setAudioUrl(null);
    appendAudit("AI", "demo_selected", id);
    doExtract(p.transcript);
  }

  const onAccept = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "accepted" } }));
    appendAudit("Dr.", "accepted", id);
  }, [appendAudit]);

  const onEdit = useCallback((id: string, v: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { state: "accepted", editedValue: v } }));
    appendAudit("Dr.", "edited", `${id}: ${v.slice(0, 60)}`);
  }, [appendAudit]);

  const onRemove = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "removed" } }));
    appendAudit("Dr.", "removed", id);
  }, [appendAudit]);

  const onUndo = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "unreviewed" } }));
    appendAudit("Dr.", "restored", id);
  }, [appendAudit]);

  const canSave = useMemo(() => {
    if (!history) return false;
    const ids = Object.keys(reviewState);
    if (ids.length === 0) return true;
    return ids.every((id) => reviewState[id]?.state === "accepted" || reviewState[id]?.state === "removed");
  }, [history, reviewState]);

  async function handleSave() {
    if (!history || !transcript || saveRef.current) return;
    saveRef.current = true;
    setSaving(true);
    setError(null);
    try {
      if (sessionId) {
        const res = await fetchWithTimeout(`/api/sessions/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "save", patientToken }),
        });
        const j = await res.json();
        if (!j.ok) throw new Error(j.error ?? "Could not save the record.");
        setAudit(j.session.reviewLog as ReviewLogEntry[]);
      } else {
        const res = await fetchWithTimeout("/api/sessions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientToken, transcript, history, stats }),
        });
        const j = await res.json();
        if (!j.ok) throw new Error(j.error ?? "Could not save the record.");
        setSessionId(j.session.id as string);
        setAudit(j.session.reviewLog as ReviewLogEntry[]);
      }
      appendAudit("Dr.", "saved", patientToken || "no token");
      setStage("saved");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      saveRef.current = false;
      setSaving(false);
    }
  }

  function resetAll() {
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    setTranscript(""); setHistory(null); setStats(null); setSttMeta(null); setExtractLatency(null);
    setProvider("—"); setReviewState({}); setHoveredQuote(null);
    setError(null); setAudioUrl(null); setSessionId(null); setTranscriptMode("Waiting for the patient");
    setAudit([]); setShowCompare(true);
  }

  function handleBegin(token: string) {
    setPatientToken(token); setMode("live"); setStage("studio"); setInterrupted(false); setHello(greeting());
    try { sessionStorage.setItem(SESSION_FLAG, "1"); } catch {}
  }
  function handleDemo(token: string) {
    setPatientToken(token); setMode("demo"); setStage("studio"); setInterrupted(false); setHello(greeting());
    try { sessionStorage.setItem(SESSION_FLAG, "1"); } catch {}
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let wasActive = false;
    try {
      wasActive = sessionStorage.getItem(SESSION_FLAG) === "1";
      if (wasActive) sessionStorage.removeItem(SESSION_FLAG);
    } catch {}
    if (params.get("demo") === "1") handleDemo("");
    else if (wasActive) setInterrupted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => { try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {} };
  }, [audioUrl]);

  if (stage === "consent") {
    return (
      <main className="scheme-light min-h-dvh bg-[#f7f8f9] px-4 py-10">
        {interrupted && (
          <div className="mx-auto mb-4 max-w-xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900" role="status">
            <p className="font-semibold">Your session ended.</p>
            <p className="mt-0.5">The page was reloaded, so the earlier draft is gone. Nothing is saved without your approval — start again below.</p>
          </div>
        )}
        <ConsentGate onBeginSession={handleBegin} onDemoMode={handleDemo} />
        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-zinc-500">Synthetic demo — no real patient data. Audio is never stored.</p>
      </main>
    );
  }

  if (stage === "saved") {
    const kept = history
      ? {
          complaints: history.complaints.filter((_, i) => reviewState[`complaint-${i}`]?.state !== "removed"),
          associated: history.associated_symptoms.filter((_, i) => reviewState[`assoc-${i}`]?.state !== "removed"),
          medications: history.medications.filter((_, i) => reviewState[`med-${i}`]?.state !== "removed"),
          allergies: history.allergies.items.filter((_, i) => reviewState[`allergy-${i}`]?.state !== "removed"),
          redFlags: history.red_flags.filter((_, i) => reviewState[`redflag-${i}`]?.state !== "removed"),
        }
      : null;

    return (
      <main className="scheme-light min-h-dvh bg-[#f7f8f9] px-4 py-10 print:bg-white print:py-0">
        <style>{`@media print { .no-print { display: none !important } html, body { background: #fff !important } @page { margin: 14mm } }`}</style>
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none">
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">Visit record saved</h1>
          <p className="mt-1 text-sm text-zinc-600">
            Patient {patientToken || "—"} · {new Date().toLocaleDateString()} · Reviewed and approved by Dr. ______
          </p>

          <div className="mt-4 space-y-3 text-sm leading-6 text-zinc-800">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Patient said, verbatim</p>
              <p className="font-serif text-base leading-7">“{transcript}”</p>
            </div>
            {kept && (
              <>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Chief complaints</p>
                  {kept.complaints.length === 0 ? <p className="text-zinc-500">None recorded.</p> : (
                    <ul className="list-disc pl-5">
                      {kept.complaints.map((c, i) => (
                        <li key={i}>{reviewState[`complaint-${i}`]?.editedValue ?? [c.symptom_en, c.duration_en, c.pattern_en].filter(Boolean).join(" · ")}{c.negated ? " (denied by the patient)" : ""}</li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Associated symptoms</p>
                  {kept.associated.length === 0 ? <p className="text-zinc-500">None recorded.</p> : (
                    <ul className="list-disc pl-5">{kept.associated.map((a, i) => <li key={i}>{reviewState[`assoc-${i}`]?.editedValue ?? a.symptom_en}{a.negated ? " (denied)" : ""}</li>)}</ul>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Medicines</p>
                  {kept.medications.length === 0 ? <p className="text-zinc-500">None named by the patient.</p> : (
                    <ul className="list-disc pl-5">{kept.medications.map((m, i) => <li key={i}>{reviewState[`med-${i}`]?.editedValue ?? [m.name_en, m.dose_en, m.frequency_en].filter(Boolean).join(" · ")}</li>)}</ul>
                  )}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Allergies</p>
                  {!history?.allergies.mentioned ? (
                    <p className="text-zinc-500">Not mentioned by the patient.</p>
                  ) : kept.allergies.length === 0 ? (
                    <p className="text-zinc-500">Mentioned, but no specific allergen was named.</p>
                  ) : (
                    <ul className="list-disc pl-5">{kept.allergies.map((al, i) => <li key={i}>{[al.name_en, al.reaction_en].filter(Boolean).join(" — ")}</li>)}</ul>
                  )}
                </div>
                {history?.past_history_en && reviewState["past_history"]?.state !== "removed" && (
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Past history</p>
                    <p>{reviewState["past_history"]?.editedValue ?? history.past_history_en}</p>
                  </div>
                )}
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">Warning signs</p>
                  {kept.redFlags.length === 0 ? <p className="text-zinc-500">None detected.</p> : (
                    <ul className="list-disc pl-5">{kept.redFlags.map((r, i) => <li key={i}>{reviewState[`redflag-${i}`]?.editedValue ?? r.flag_en}</li>)}</ul>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="mt-4 space-y-1 border-t border-zinc-200 pt-3 text-xs leading-5 text-zinc-500">
            {stats && (
              <p>Verification: {stats.grounded} of {stats.totalQuotes} quotes matched the patient&apos;s words{stats.remapped ? ` · ${stats.remapped} auto-matched` : ""}{stats.failed ? ` · ${stats.failed} flagged for manual check` : ""}.</p>
            )}
            <p>Voice processed in memory only — never stored · Speech engine {sttMeta?.provider ?? "—"}{sttMeta?.latencyMs ? ` · ${(sttMeta.latencyMs / 1000).toFixed(1)}s` : ""}{extractLatency ? ` · Extraction ${(extractLatency / 1000).toFixed(1)}s` : ""}</p>
            <p>Every line above was accepted, edited or removed by the doctor. Nothing was added by the system.</p>
          </div>

          <div className="no-print mt-5 flex flex-wrap justify-center gap-2">
            <button onClick={() => window.print()} className="min-h-[48px] rounded-full bg-teal-700 px-6 py-2.5 text-base font-semibold text-white hover:bg-teal-800">Print</button>
            <button onClick={() => { resetAll(); setStage("studio"); }} className="min-h-[48px] rounded-full border border-zinc-300 bg-white px-6 py-2.5 text-base font-semibold text-zinc-700 hover:bg-zinc-50">Start next patient</button>
          </div>
        </div>
        <p className="no-print mx-auto mt-4 max-w-2xl text-center text-xs text-zinc-500">Built at Aayu 2026, Jodhpur · Team MAVERICKS · PS T04</p>
      </main>
    );
  }

  return (
    <main className="scheme-light min-h-dvh bg-[#f7f8f9]">
      <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div>
            <p className="text-base font-bold tracking-tight text-zinc-900">SWASTH AI</p>
            <p className="text-xs text-zinc-500">{hello}, Doctor</p>
          </div>
          <div className="flex items-center gap-2">
            {patientToken ? (
              <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">{patientToken}</span>
            ) : (
              <span className="text-xs text-zinc-500">No patient token</span>
            )}
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${mode === "demo" ? "border border-amber-200 bg-amber-50 text-amber-900" : "border border-teal-200 bg-teal-50 text-teal-800"}`}>{mode === "demo" ? "Demo" : "Live"}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-4 px-4 py-4 md:py-6">
        <DemoModeBar visible={mode === "demo"} />

        <div className="flex flex-wrap items-center gap-1.5" aria-label="Progress">
          {[
            { k: "record", label: "1 Record" },
            { k: "review", label: "2 Transcript" },
            { k: "draft", label: "3 Draft" },
            { k: "saved", label: "4 Saved" },
          ].map((s) => (
            <span key={s.k} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${step === s.k ? "border-teal-700 bg-teal-700 text-white" : "border-zinc-200 bg-white text-zinc-500"}`}>{s.label}</span>
          ))}
          <span className="ml-auto hidden text-xs text-zinc-500 sm:inline">Record → transcript → draft → saved</span>
        </div>

        {history && showCompare && <TwoNotesCompare history={history} transcript={transcript} onSkip={() => setShowCompare(false)} />}

        {(sttMeta || extractLatency !== null || stats) && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {sttMeta?.provider && <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 font-semibold text-teal-800">{sttMeta.provider}{sttMeta.latencyMs ? ` · ${(sttMeta.latencyMs / 1000).toFixed(1)}s` : ""}</span>}
            {extractLatency !== null && <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">Extraction {(extractLatency / 1000).toFixed(1)}s</span>}
            {stats && <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">{stats.grounded}/{stats.totalQuotes} quotes verified{stats.remapped ? ` · ${stats.remapped} auto-matched` : ""}</span>}
          </div>
        )}

        {error && (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3" role="alert">
            <span aria-hidden className="text-lg">⚠️</span>
            <p className="min-w-[12rem] flex-1 text-sm leading-6 text-red-900">{error}</p>
            <div className="flex gap-2">
              <button onClick={() => doExtract(transcript)} disabled={busy || !transcript.trim()} className="min-h-[44px] rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 disabled:opacity-40">Try again</button>
              <button onClick={() => setError(null)} className="min-h-[44px] rounded-full border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-800 hover:bg-red-50">Dismiss</button>
            </div>
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold tracking-tight text-zinc-900">Language</h2>
                <LanguageBadges language={lang === "auto" ? "Auto (hi / Hinglish / Marwari)" : lang} />
              </div>
              <label className="mt-3 block text-sm font-semibold text-zinc-700" htmlFor="lang">Spoken language</label>
              <select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="mt-1 min-h-[44px] w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20">
                <option value="auto">Auto — Hindi, Hinglish or Marwari</option>
                <option value="hi-IN">Hindi</option>
                <option value="hinglish">Hinglish</option>
                <option value="marwari">Marwari</option>
              </select>
            </div>

            <Recorder onWavReady={handleWavReady} onError={(m) => setError(m)} busy={loadingExtract} />

            {audioUrl && (
              <div className="rounded-2xl border border-zinc-200 bg-white p-3">
                <p className="text-sm font-semibold text-zinc-700">Playback — held in memory only</p>
                <audio controls src={audioUrl} className="mt-2 w-full" />
              </div>
            )}

            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <h3 className="text-base font-bold tracking-tight text-zinc-900">Demo patients</h3>
              <p className="text-sm text-zinc-600">No microphone and no network needed. Pick one to walk through the whole flow.</p>
              <div className="mt-2 grid gap-2">
                {DEMO_PATIENTS.map((p) => (
                  <button key={p.id} onClick={() => pickDemo(p.id)} disabled={busy} className="min-h-[44px] rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-left hover:bg-white disabled:cursor-not-allowed disabled:opacity-50">
                    <p className="text-sm font-semibold text-zinc-900">{p.label}</p>
                    <p className="mt-0.5 text-sm leading-6 text-zinc-700">“{p.transcript}”</p>
                  </button>
                ))}
              </div>
            </div>

            <TranscriptPanel transcript={transcript} modeLabel={transcriptMode} provider={sttMeta?.provider} latencyMs={sttMeta?.latencyMs ?? null} languageMix={history?.language_mix ?? null} highlightedSpan={hoveredQuote} editable onTranscriptChange={(v) => setTranscript(v)} />

            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => doExtract(transcript)} disabled={busy} className="min-h-[48px] rounded-full bg-teal-700 px-6 py-2.5 text-base font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-40">
                {loadingExtract ? "Reading the transcript…" : "Build the draft"}
              </button>
              <button onClick={startWebSpeech} disabled={busy} className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40">Use browser mic</button>
              <button onClick={resetAll} disabled={busy} className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-40">Clear</button>
              <span className="text-xs text-zinc-500">Engine: <strong>{provider}</strong></span>
            </div>
          </div>

          <div className="space-y-4">
            {loadingExtract && !history && (
              <div className="rounded-2xl border border-zinc-200 bg-white p-4" aria-busy="true" aria-live="polite">
                <p className="text-base font-semibold text-zinc-800">Reading the patient&apos;s words…</p>
                <p className="text-sm text-zinc-600">Matching every fact back to the transcript. This takes a few seconds.</p>
                <div className="mt-3 space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 animate-pulse rounded-xl bg-zinc-100" style={{ animationDelay: `${i * 120}ms` }} />
                  ))}
                </div>
              </div>
            )}

            {!history && !loadingExtract && (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
                <p aria-hidden className="text-2xl">🩺</p>
                <p className="mt-2 text-base font-semibold text-zinc-800">No draft yet</p>
                <p className="mt-1 text-sm leading-6 text-zinc-600">
                  Record the patient, or pick a demo patient. Every fact in the draft points back to the exact words that produced it.
                </p>
              </div>
            )}

            {history && (
              <HistoryReview history={history} reviewState={reviewState} onAccept={onAccept} onEdit={onEdit} onRemove={onRemove} onUndo={onUndo} onHoverQuote={setHoveredQuote} onSave={handleSave} canSave={canSave} saving={saving} />
            )}

            <AuditLog entries={audit} />
          </div>
        </div>

        <footer className="pb-8 text-center text-xs text-zinc-500">Built at Aayu 2026, Jodhpur · Team MAVERICKS · PS T04 · No audio stored</footer>
      </div>
    </main>
  );
}
