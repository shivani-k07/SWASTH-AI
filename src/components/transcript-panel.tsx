"use client";

import { useMemo } from "react";

type Props = {
  transcript: string;
  modeLabel: string;
  provider?: string;
  latencyMs?: number | null;
  languageMix?: { hindi: number; hinglish: number; marwari: number; english: number } | null;
  hoveredQuoteId?: string | null;
  onQuoteClick?: (id: string) => void;
  onTranscriptChange?: (v: string) => void;
  editable?: boolean;
  highlightedSpan?: string | null;
};

const MIX_LABEL: Record<string, string> = {
  hindi: "हिंदी",
  hinglish: "Hinglish",
  marwari: "मारवाड़ी",
  english: "English",
};

export function TranscriptPanel({ transcript, modeLabel, provider, latencyMs, languageMix, hoveredQuoteId: _hovered, onTranscriptChange, editable, highlightedSpan }: Props) {
  const segments = useMemo(() => {
    if (!transcript) return [{ text: "", key: "empty" }];
    if (!highlightedSpan) return [{ text: transcript, key: "all" }];
    const idx = transcript.indexOf(highlightedSpan);
    if (idx === -1) return [{ text: transcript, key: "all" }];
    return [
      { text: transcript.slice(0, idx), key: "a" },
      { text: highlightedSpan, key: "hl" },
      { text: transcript.slice(idx + highlightedSpan.length), key: "b" },
    ];
  }, [transcript, highlightedSpan]);

  const mix = languageMix
    ? (Object.entries(languageMix) as [string, number][])
        .filter(([, v]) => v >= 0.05)
        .sort((a, b) => b[1] - a[1])
    : [];

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-zinc-100 px-4 py-3">
        <h2 className="text-base font-bold tracking-tight text-zinc-900">What the patient said</h2>
        <span className="shrink-0 rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-semibold text-zinc-600">{modeLabel}</span>
      </div>
      <div className="p-4">
        <div className="rounded-xl border border-zinc-200 bg-[#fffdf5] p-3.5 font-serif text-base leading-8 text-zinc-900" aria-live="polite">
          {segments.map((s) =>
            s.key === "hl" ? (
              <mark key={s.key} className="rounded bg-butter-tint px-1 py-0.5 font-medium text-ink">{s.text}</mark>
            ) : (
              <span key={s.key}>{s.text || (transcript ? "" : "Nothing yet. Record the patient, or pick a demo patient to see how it works.")}</span>
            ),
          )}
        </div>

        {mix.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-zinc-500">Detected:</span>
            {mix.map(([k, v]) => (
              <span key={k} className="rounded-full border border-butter/40 bg-butter/10 px-2.5 py-1 text-xs font-semibold text-ink">
                {MIX_LABEL[k] ?? k} {Math.round(v * 100)}%
              </span>
            ))}
          </div>
        )}

        {(provider || latencyMs) && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {provider && (
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                {provider}{latencyMs ? ` · ${(latencyMs / 1000).toFixed(1)}s` : ""}
              </span>
            )}
          </div>
        )}

        {editable && onTranscriptChange && (
          <>
            <label className="mt-3 block text-sm font-semibold text-zinc-700" htmlFor="transcript-input">Correct the transcript</label>
            <p className="text-xs text-zinc-500">Fix a misheard word, then re-run the extraction.</p>
            <textarea id="transcript-input" value={transcript} onChange={(e) => onTranscriptChange(e.target.value)} rows={3} className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20" />
          </>
        )}
      </div>
    </div>
  );
}
