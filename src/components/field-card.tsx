"use client";

import { useState } from "react";

type FieldCardProps = {
  id: string;
  title: string; // clinical English value
  quote: string;
  quoteLang?: string;
  confidence?: "high" | "medium" | "low";
  grounding?: { grounded: boolean; remapped?: boolean; review_note?: string } | null;
  negated?: boolean;
  state: "unreviewed" | "accepted" | "removed";
  onAccept: () => void;
  onEdit: (newValue: string) => void;
  onRemove: () => void;
  onUndo: () => void;
  onHover?: (on: boolean) => void;
  autoMatched?: boolean;
};

function confidenceBadge(c: "high" | "medium" | "low") {
  if (c === "high") return "border-teal-700 bg-teal-700 text-white";
  if (c === "medium") return "border-amber-300 bg-amber-100 text-amber-900";
  return "border-red-300 bg-white text-red-700";
}

function borderFor(state: string, grounded: boolean | undefined, confidence: string | undefined) {
  if (state === "removed") return "border-l-red-600";
  if (grounded === false) return "border-l-red-500";
  if (state === "accepted") return "border-l-teal-700";
  if (confidence === "low") return "border-l-amber-400";
  return "border-l-zinc-300";
}

export function FieldCard({ id, title, quote, quoteLang, confidence, grounding, negated, state, onAccept, onEdit, onRemove, onUndo, onHover, autoMatched }: FieldCardProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const ungrounded = grounding ? grounding.grounded === false : !quote.trim();

  if (state === "removed") {
    return (
      <div id={id} className="flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2">
        <span className="text-base text-red-800 line-through">{title}</span>
        <button onClick={onUndo} className="min-h-[44px] rounded-full border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Undo</button>
      </div>
    );
  }

  return (
    <div
      id={id}
      className={`rounded-xl border bg-white p-3 border-l-4 ${borderFor(state, grounding?.grounded, confidence)} ${state === "accepted" ? "opacity-95" : ""}`}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
    >
      <div className="flex items-start justify-between gap-2">
        <p className={`text-base font-semibold leading-6 ${negated ? "text-amber-800" : "text-zinc-900"}`}>{negated ? `Patient denied: ${title}` : title}</p>
        {confidence && <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${confidenceBadge(confidence)}`}>{confidence}</span>}
      </div>

      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">In the patient&apos;s words</p>
      <p className="mt-0.5 text-base italic leading-6 text-zinc-700" onMouseEnter={() => onHover?.(true)} onMouseLeave={() => onHover?.(false)}>
        {quote.trim() ? `“${quote}”` : "— no quote captured"}
        {quoteLang && <span className="ml-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 text-xs not-italic text-zinc-600">{quoteLang}</span>}
        {(autoMatched || grounding?.remapped) && (
          <span className="ml-1.5 rounded-full border border-sky-300 bg-sky-50 px-2 py-0.5 text-xs font-semibold not-italic text-sky-800">auto-matched</span>
        )}
      </p>

      {ungrounded && (
        <div className="mt-2 rounded-lg border border-red-300 bg-red-50 px-2.5 py-1.5 text-sm font-medium text-red-800" role="alert">
          Quote not found in the transcript — check this one by hand before saving.
        </div>
      )}
      {grounding?.review_note && !ungrounded && (
        <div className="mt-2 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-sm text-sky-900">{grounding.review_note}</div>
      )}

      {editing ? (
        <div className="mt-2 flex gap-2">
          <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} aria-label={`Edit ${title}`} className="flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-2 text-base outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20" />
          <div className="flex flex-col gap-1">
            <button onClick={() => { onEdit(draft); setEditing(false); }} className="min-h-[44px] rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">Save</button>
            <button onClick={() => { setDraft(title); setEditing(false); }} className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700">Cancel</button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button onClick={onAccept} className="min-h-[44px] rounded-full border border-teal-200 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100">✓ Accept</button>
          <button onClick={() => setEditing(true)} className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">✎ Edit</button>
          <button onClick={onRemove} className="min-h-[44px] rounded-full border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">× Remove</button>
        </div>
      )}
    </div>
  );
}
