"use client";

import type { History } from "@/lib/extract/schema";

export function TwoNotesCompare({ history, transcript, onSkip }: { history: History | null; transcript: string; onSkip?: () => void }) {
  if (!history) return null;

  const firstSymptom = history.complaints[0]?.symptom_en ?? "—";
  const generic = `${firstSymptom}.`;

  const bullets: { label: string; quote: string }[] = [];
  for (const c of history.complaints) {
    bullets.push({ label: c.symptom_en, quote: c.verbatim_quote });
    if (c.duration_en && c.duration_quote) bullets.push({ label: c.duration_en, quote: c.duration_quote });
    if (c.pattern_en && c.pattern_quote) bullets.push({ label: c.pattern_en, quote: c.pattern_quote });
  }
  for (const r of history.red_flags) bullets.push({ label: `${r.flag_en} (warning sign)`, quote: r.verbatim_quote });

  const counts = {
    symptoms: history.complaints.length + history.associated_symptoms.length,
    patterns: history.complaints.filter((c) => c.pattern_en || c.duration_en).length,
    redFlags: history.red_flags.length,
  };

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold tracking-tight text-zinc-900">See the difference</h2>
          <p className="text-sm text-zinc-600">The same patient, written two ways.</p>
        </div>
        {onSkip && <button onClick={onSkip} className="min-h-[44px] shrink-0 rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">Close</button>}
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-bold tracking-wide text-red-800">✗ A rushed note</p>
          <p className="mt-1 font-serif text-base leading-7 text-zinc-800">{generic}</p>
          <p className="mt-1 text-sm text-red-800">What a two-minute consult usually captures.</p>
        </div>
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-3">
          <p className="text-sm font-bold tracking-wide text-teal-800">✓ The SWASTH AI note</p>
          <ul className="mt-1 list-disc pl-5 font-serif text-base leading-7 text-zinc-800">
            {bullets.length === 0 ? <li>No grounded facts yet.</li> : bullets.map((b, i) => (
              <li key={i}>{b.label} <sup className="text-xs text-zinc-500">[{i + 1}]</sup></li>
            ))}
          </ul>
          {bullets.length > 0 && (
            <p className="mt-1.5 text-sm text-zinc-700">
              {bullets.map((b, i) => `[${i + 1}] “${b.quote}”`).join("  ")}
            </p>
          )}
        </div>
      </div>

      {transcript.trim().length > 0 && (
        <div className="mt-3 rounded-xl border border-zinc-200 bg-[#fffdf5] p-3">
          <p className="font-mono text-sm leading-6 text-zinc-700">{transcript}</p>
          <p className="mt-1.5 text-sm font-semibold text-zinc-900">
            {counts.symptoms} symptom{counts.symptoms === 1 ? "" : "s"}{counts.patterns ? `, ${counts.patterns} pattern${counts.patterns === 1 ? "" : "s"}` : ""}{counts.redFlags ? `, ${counts.redFlags} warning sign${counts.redFlags === 1 ? "" : "s"}` : ""}. Nothing added. Nothing lost.
          </p>
        </div>
      )}
    </div>
  );
}
