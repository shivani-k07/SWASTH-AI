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

export default function Page() {
  const [stage, setStage] = useState<Stage>("consent");
  const [patientToken, setPatientToken] = useState("");
  const [mode, setMode] = useState<Mode>("live");

  const [lang, setLang] = useState("auto");
  const [transcript, setTranscript] = useState("");
  const [transcriptMode, setTranscriptMode] = useState("Demo transcript");
  const [history, setHistory] = useState<GroundedHistory | null>(null);
  const [stats, setStats] = useState<{ totalQuotes: number; grounded: number; remapped: number; failed: number } | null>(null);
  const [sttMeta, setSttMeta] = useState<{ provider?: string; latencyMs?: number } | null>(null);
  const [extractLatency, setExtractLatency] = useState<number | null>(null);
  const [provider, setProvider] = useState<string>("—");

  const [reviewState, setReviewState] = useState<Record<string, { state: "unreviewed" | "accepted" | "removed"; editedValue?: string }>>({});
  const [hoveredQuote, setHoveredQuote] = useState<string | null>(null);
  const [audit, setAudit] = useState<ReviewLogEntry[]>([]);
  const [highlightedSpan, setHighlightedSpan] = useState<string | null>(null);

  const [loadingExtract, setLoadingExtract] = useState(false);
  const [loadingSTT, setLoadingSTT] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showCompare, setShowCompare] = useState(true);

  const recogRef = useRef<unknown>(null);

  const step: Step = useMemo(() => {
    if (stage === "saved") return "saved";
    if (history) return "draft";
    if (transcript.trim()) return "review";
    return "record";
  }, [stage, history, transcript]);

  function appendAudit(actor: ReviewLogEntry["actor"], action: string, detail?: string) {
    setAudit((a) => [...a, { at: new Date().toISOString(), actor, action, detail, patientToken }]);
  }

  function initReviewState(h: GroundedHistory) {
    const rs: Record<string, { state: "unreviewed" | "accepted" | "removed" }> = {};
    h.complaints.forEach((_, i) => (rs[`complaint-${i}`] = { state: "unreviewed" }));
    h.associated_symptoms.forEach((_, i) => (rs[`assoc-${i}`] = { state: "unreviewed" }));
    h.medications.forEach((_, i) => (rs[`med-${i}`] = { state: "unreviewed" }));
    h.allergies.items.forEach((_, i) => (rs[`allergy-${i}`] = { state: "unreviewed" }));
    h.red_flags.forEach((_, i) => (rs[`redflag-${i}`] = { state: "unreviewed" }));
    if (h.past_history_en) rs["past_history"] = { state: "unreviewed" };
    setReviewState(rs);
  }

  async function doExtract(t: string) {
    const trimmed = t.trim();
    if (!trimmed) { setError("Transcript is empty"); return; }
    setLoadingExtract(true);
    setError(null);
    try {
      const res = await fetch("/api/extract", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript: trimmed }) });
      const json = await res.json();
      if (!json.ok) throw new Error(json.error ?? "Extraction failed");
      const h = json.history as GroundedHistory;
      setHistory(h);
      setStats(json.stats ?? null);
      setExtractLatency(json.latencyMs ?? 0);
      setProvider(json.provider ?? "demo");
      initReviewState(h);
      appendAudit("AI", "extracted", `${h.complaints.length} complaints via ${json.provider}`);
      setShowCompare(true);
      // create session draft
      try {
        const sres = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientToken, transcript: trimmed, history: h, stats: json.stats }) });
        const sjson = await sres.json();
        if (sjson.ok) {
          setSessionId(sjson.session.id as string);
          setAudit(sjson.session.reviewLog as ReviewLogEntry[]);
        }
      } catch {}
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoadingExtract(false);
    }
  }

  async function handleWavReady(wav: Blob) {
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    const url = URL.createObjectURL(wav);
    setAudioUrl(url);
    setTranscriptMode("Transcribing…");
    setLoadingSTT(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("audio", wav, "audio.wav");
      // spec uses "audio" field
      const res = await fetch("/api/transcribe", { method: "POST", body: fd });
      const json = await res.json();
      if (json.ok && json.transcript) {
        setTranscript(json.transcript as string);
        setTranscriptMode(`Live transcript — ${json.provider}`);
        setSttMeta({ provider: json.provider, latencyMs: json.latencyMs });
        setProvider(json.provider as string);
        appendAudit("AI", "transcribed", `via ${json.provider} ${(json.latencyMs / 1000).toFixed(1)}s`);
        await doExtract(json.transcript as string);
      } else {
        const msg = json.error ?? "All speech engines unreachable — switch to Demo Mode.";
        setError(`${msg} — Use a Demo Patient or Web Speech.`);
        setTranscriptMode("Demo transcript (type or use sample)");
      }
    } catch (e) {
      setError((e as Error).message);
      setTranscriptMode("Demo transcript");
    } finally {
      setLoadingSTT(false);
    }
  }

  function startWebSpeech() {
    const SR: unknown = (window as unknown as { webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown }).webkitSpeechRecognition ?? (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
    if (!SR) { setError("Web Speech API not supported. Use a Demo Patient."); return; }
    const Rec = SR as new () => { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((e: { results: { transcript: string }[][] }) => void) | null; onerror: ((e: { error: string }) => void) | null; };
    const r = new Rec();
    try { r.lang = lang === "auto" ? "hi-IN" : lang; } catch {}
    r.interimResults = false; r.continuous = false;
    r.onresult = (e) => {
      const t = (e.results?.[0]?.[0] as unknown as { transcript: string })?.transcript ?? "";
      if (t) { setTranscript(t); setTranscriptMode("Web Speech transcript (browser)"); appendAudit("AI", "webspeech_transcribed"); doExtract(t); }
    };
    r.onerror = (e) => setError(`Web Speech error: ${e.error}`);
    r.start(); recogRef.current = r; setError(null);
  }

  function pickDemo(id: string) {
    const p = DEMO_PATIENTS.find((x) => x.id === id);
    if (!p) return;
    setTranscript(p.transcript);
    setTranscriptMode("Demo transcript — sample patient (instant)");
    setSttMeta({ provider: "demo", latencyMs: 0 });
    setError(null);
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    setAudioUrl(null);
    appendAudit("AI", "demo_selected", id);
    // auto-extract via real API; if LLM unreachable, cachedHistory is fallback inside route — but we also keep it client side for airplane mode
    doExtract(p.transcript);
  }

  const onAccept = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "accepted", editedValue: prev[id]?.editedValue } }));
    appendAudit("Dr.", "accepted", id);
  }, [patientToken]);

  const onEdit = useCallback((id: string, v: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { state: "accepted", editedValue: v } }));
    appendAudit("Dr.", "edited", `${id}: ${v.slice(0, 60)}`);
  }, [patientToken]);

  const onRemove = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "removed" } }));
    appendAudit("Dr.", "removed", id);
  }, [patientToken]);

  const onUndo = useCallback((id: string) => {
    setReviewState((prev) => ({ ...prev, [id]: { ...prev[id], state: "unreviewed" } }));
    appendAudit("Dr.", "restored", id);
  }, [patientToken]);

  const canSave = useMemo(() => {
    if (!history) return false;
    const ids: string[] = [];
    history.complaints.forEach((_, i) => ids.push(`complaint-${i}`));
    history.associated_symptoms.forEach((_, i) => ids.push(`assoc-${i}`));
    history.medications.forEach((_, i) => ids.push(`med-${i}`));
    history.allergies.items.forEach((_, i) => ids.push(`allergy-${i}`));
    history.red_flags.forEach((_, i) => ids.push(`redflag-${i}`));
    if (history.past_history_en) ids.push("past_history");
    if (ids.length === 0) return true; // e.g. P1 has complaints+redflag so not empty; but generic empty history should still be saveable
    return ids.every((id) => reviewState[id]?.state === "accepted" || reviewState[id]?.state === "removed");
  }, [history, reviewState]);

  async function handleSave() {
    if (!history || !transcript) return;
    try {
      // if sessionId exists, PATCH save, else POST
      if (sessionId) {
        const res = await fetch(`/api/sessions/${sessionId}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "save", patientToken }) });
        const j = await res.json();
        if (j.ok) setAudit(j.session.reviewLog as ReviewLogEntry[]);
      } else {
        const res = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientToken, transcript, history, stats }) });
        const j = await res.json();
        if (j.ok) { setSessionId(j.session.id as string); setAudit(j.session.reviewLog as ReviewLogEntry[]); }
      }
      setStage("saved");
    } catch (e) { setError((e as Error).message); }
  }

  function resetAll() {
    try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {}
    setTranscript(""); setHistory(null); setStats(null); setSttMeta(null); setExtractLatency(null);
    setProvider("—"); setReviewState({}); setHoveredQuote(null); setHighlightedSpan(null);
    setError(null); setAudioUrl(null); setSessionId(null); setTranscriptMode("Demo transcript"); setAudit([]); setShowCompare(true);
  }

  function handleBegin(token: string) { setPatientToken(token); setMode("live"); setStage("studio"); }
  function handleDemo(token: string) { setPatientToken(token); setMode("demo"); setStage("studio"); }

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") === "1") handleDemo("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { return () => { try { if (audioUrl) URL.revokeObjectURL(audioUrl); } catch {} }; }, [audioUrl]);

  // hover -> highlightedSpan for transcript panel
  useEffect(() => { setHighlightedSpan(hoveredQuote); }, [hoveredQuote]);

  if (stage === "consent") {
    return (
      <main className="min-h-dvh bg-[#f7f8f9] px-4 py-10">
        <ConsentGate onBeginSession={handleBegin} onDemoMode={handleDemo} />
        <p className="mx-auto mt-6 max-w-xl text-center text-xs text-zinc-500">Synthetic demo — no real patient data. Audio is never stored.</p>
      </main>
    );
  }

  if (stage === "saved") {
    return (
      <main className="min-h-dvh bg-[#f7f8f9] px-4 py-10 print:bg-white">
        <style>{`@media print { header, button { display: none !important } body { background: white } }`}</style>
        <div className="mx-auto max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm print:shadow-none print:border-0">
          <h1 className="text-lg font-bold tracking-tight text-zinc-900">Verified History — Saved</h1>
          <p className="mt-1 text-sm text-zinc-600">Patient {patientToken || "—"} · {new Date().toLocaleDateString()} · Reviewed and approved by Dr. ______</p>
          <div className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs leading-5 text-zinc-700">
            <p className="font-mono text-xs">Transcript: “{transcript}”</p>
            {history && <pre className="mt-2 whitespace-pre-wrap font-sans text-xs">{JSON.stringify(history, null, 2)}</pre>}
            {stats && <p className="mt-2 text-xs">Grounding: {stats.grounded}/{stats.totalQuotes} verified {stats.remapped ? `· ${stats.remapped} remapped` : ""}</p>}
          </div>
          <p className="mt-3 text-xs text-zinc-500">Voice processed in memory only — never stored · STT {sttMeta?.provider ?? "—"} {sttMeta?.latencyMs ? `· ${(sttMeta.latencyMs / 1000).toFixed(1)}s` : ""} · Extraction {extractLatency ? `${(extractLatency / 1000).toFixed(1)}s` : ""}</p>
          <div className="mt-4 flex justify-center gap-2 print:hidden">
            <button onClick={() => window.print()} className="rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800">Print</button>
            <button onClick={() => { resetAll(); setStage("studio"); }} className="rounded-full border border-zinc-300 bg-white px-5 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">Start New Session</button>
          </div>
        </div>
        <p className="mx-auto mt-4 max-w-2xl text-center text-xs text-zinc-500">Built at Aayu 2026, Jodhpur · Team MAVERICKS · PS T04</p>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[#f7f8f9]">
      <header className="sticky top-0 z-10 border-b border-zinc-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm font-bold tracking-tight text-zinc-900">SWASTH AI</p>
          <div className="flex items-center gap-2">
            {patientToken ? <span className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-semibold text-zinc-700">{patientToken}</span> : <span className="text-xs text-zinc-500">No token</span>}
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${mode === "demo" ? "border border-amber-200 bg-amber-50 text-amber-900" : "border border-teal-200 bg-teal-50 text-teal-800"}`}>{mode === "demo" ? "Demo" : "Live"}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-4 px-4 py-4 md:py-6">
        <DemoModeBar visible={mode === "demo"} />

        {history && showCompare && <TwoNotesCompare history={history} transcript={transcript} onSkip={() => setShowCompare(false)} />}

        <div className="flex flex-wrap gap-1.5" aria-label="Progress">
          {[
            { k: "record", label: "1 Record" },
            { k: "review", label: "2 Transcript" },
            { k: "draft", label: "3 Draft" },
            { k: "saved", label: "4 Saved" },
          ].map((s) => (
            <span key={s.k} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${step === s.k ? "border-teal-700 bg-teal-700 text-white" : "border-zinc-200 bg-white text-zinc-500"}`}>{s.label}</span>
          ))}
          <span className="ml-auto text-xs text-zinc-500">Recording → transcript review → draft → saved</span>
        </div>

        {(sttMeta || extractLatency !== null || stats) && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {sttMeta?.provider && <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 font-semibold text-teal-800">{sttMeta.provider} · {(sttMeta.latencyMs! / 1000).toFixed(1)}s</span>}
            {extractLatency !== null && <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">Extraction {(extractLatency / 1000).toFixed(1)}s</span>}
            {stats && <span className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-zinc-700">{stats.grounded}/{stats.totalQuotes} quotes verified {stats.remapped ? `· ${stats.remapped} remapped` : ""}</span>}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-zinc-900">1 · Language</h2>
                <LanguageBadges language={lang === "auto" ? "Auto (hi / Hinglish / Marwari)" : lang} />
              </div>
              <label className="mt-3 block text-xs font-semibold text-zinc-700" htmlFor="lang">Language selector</label>
              <select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20">
                <option value="auto">Auto (Hindi / Hinglish / Marwari)</option>
                <option value="hi-IN">Hindi</option>
                <option value="hinglish">Hinglish</option>
                <option value="marwari">Marwari</option>
              </select>
            </div>

            <Recorder onWavReady={handleWavReady} onError={(m) => setError(m)} />

            {audioUrl && (
              <div className="rounded-2xl border border-zinc-200 bg-white p-3">
                <p className="text-xs font-semibold text-zinc-700">Playback (in-memory)</p>
                <audio controls src={audioUrl} className="mt-2 w-full" />
                <p className="mt-1 text-xs text-zinc-500">🛡️ Voice processed in memory only — never stored</p>
              </div>
            )}
            <div className="rounded-2xl border border-zinc-200 bg-white p-3">
              <p className="text-xs font-semibold text-zinc-700">Web Speech fallback</p>
              <button onClick={startWebSpeech} className="mt-2 rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50">Try Web Speech</button>
            </div>

            <div className="rounded-2xl border border-zinc-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-zinc-900">Demo patients — sample patients enabled</h3>
              <div className="mt-2 grid gap-2">
                {DEMO_PATIENTS.map((p) => (
                  <button key={p.id} onClick={() => pickDemo(p.id)} className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-left hover:bg-white">
                    <p className="text-xs font-semibold text-zinc-900">{p.label}</p>
                    <p className="mt-1 text-sm leading-6 text-zinc-700">“{p.transcript}”</p>
                  </button>
                ))}
              </div>
            </div>

            <TranscriptPanel transcript={transcript} modeLabel={transcriptMode} provider={sttMeta?.provider} latencyMs={sttMeta?.latencyMs ?? null} languageMix={history?.language_mix ?? null} highlightedSpan={highlightedSpan} editable onTranscriptChange={(v) => setTranscript(v)} />

            <div className="flex flex-wrap gap-2">
              <button onClick={() => doExtract(transcript)} disabled={loadingExtract || loadingSTT} className="rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40">
                {loadingExtract ? "Extracting…" : "Extract grounded history"}
              </button>
              <button onClick={resetAll} className="rounded-full border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">Reset</button>
              <span className="self-center text-xs text-zinc-500">Provider: <strong>{provider}</strong></span>
            </div>
            {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800" role="alert">{error}</p>}
          </div>

          <div className="space-y-4">
            {!history ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-8 text-center">
                <p className="text-sm font-semibold text-zinc-700">No draft yet</p>
                <p className="mt-1 text-xs text-zinc-500">Record or pick a Demo Patient, then Extract. Every fact will show its exact source phrase.</p>
              </div>
            ) : (
              <HistoryReview history={history} reviewState={reviewState} onAccept={onAccept} onEdit={onEdit} onRemove={onRemove} onUndo={onUndo} onHoverQuote={setHoveredQuote} onSave={handleSave} canSave={canSave} transcript={transcript} />
            )}
            <AuditLog entries={audit} />
          </div>
        </div>

        <footer className="pb-8 text-center text-xs text-zinc-500">Built at Aayu 2026, Jodhpur · Team MAVERICKS · PS T04 · No audio stored · Latency badges · Print-ready saved view</footer>
      </div>
    </main>
  );
}
