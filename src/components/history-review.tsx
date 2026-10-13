"use client";

import { FieldCard } from "@/components/field-card";
import type { History } from "@/lib/extract/schema";
import type { ReactNode } from "react";

type ReviewState = Record<string, { state: "unreviewed" | "accepted" | "removed"; editedValue?: string; at?: string }>;

type Props = {
  transcript: string;
  history: History & { _grounding?: Record<string, { grounded: boolean; remapped?: boolean; review_note?: string }> };
  reviewState: ReviewState;
  onAccept: (id: string) => void;
  onEdit: (id: string, v: string) => void;
  onRemove: (id: string) => void;
  onUndo: (id: string) => void;
  onHoverQuote: (quote: string | null) => void;
  onSave: () => void;
  canSave: boolean;
  saving?: boolean;
};

function idFor(prefix: string, i: number) { return `${prefix}-${i}`; }

const SECTIONS = [
  { heading: "What the patient said", sub: "Chief complaints" },
  { heading: "Other things mentioned", sub: "Associated symptoms" },
  { heading: "Medicines", sub: "Current or recent" },
  { heading: "Allergies", sub: "Only what the patient said" },
  { heading: "Past history", sub: "Earlier illness, surgery, treatment" },
  { heading: "Warning signs", sub: "Red flags — check these first" },
  { heading: "Could not be filed", sub: "Important words we could not map to a field" },
] as const;

function Section({ heading, sub, children }: { heading: string; sub: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="text-base font-bold tracking-tight text-zinc-900">{heading}</h3>
      <p className="text-xs text-zinc-500">{sub}</p>
      <div className="mt-2 grid gap-2">{children}</div>
    </section>
  );
}

export function HistoryReview({ transcript: _transcript, history, reviewState, onAccept, onEdit, onRemove, onUndo, onHoverQuote, onSave, canSave, saving }: Props) {
  const g = history._grounding ?? {};
  const unmapped = history.unmapped_important_quotes ?? [];

  const total =
    history.complaints.length +
    history.associated_symptoms.length +
    history.medications.length +
    history.allergies.items.length +
    history.red_flags.length +
    unmapped.length +
    (history.past_history_en ? 1 : 0);

  const checked = Object.values(reviewState).filter((r) => r.state === "accepted" || r.state === "removed").length;
  const pct = total ? Math.min(100, Math.round((checked / total) * 100)) : 100;
  const ungroundedCount = Object.values(g).filter((v) => v.grounded === false).length;

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold tracking-tight text-zinc-900">Check the draft</h2>
        <span className="text-sm text-zinc-600" aria-live="polite">{checked} of {total} checked</span>
      </div>
      <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-teal-700 transition-all" style={{ width: `${pct}%` }} />
      </div>
      {ungroundedCount > 0 && (
        <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-sm font-medium text-red-800">
          {ungroundedCount} item{ungroundedCount > 1 ? "s" : ""} could not be matched to the patient&apos;s words — check by hand.
        </p>
      )}

      <div className="mt-4 space-y-5">
        <Section heading={SECTIONS[0].heading} sub={SECTIONS[0].sub}>
          {history.complaints.length === 0 && <p className="text-sm text-zinc-500">Nothing filed here.</p>}
          {history.complaints.map((c, i) => {
            const id = idFor("complaint", i);
            const st = reviewState[id]?.state ?? "unreviewed";
            const title = reviewState[id]?.editedValue ?? [c.symptom_en, c.duration_en, c.pattern_en].filter(Boolean).join(" · ");
            return (
              <FieldCard key={id} id={id} title={title} quote={c.verbatim_quote} quoteLang={c.quote_lang} confidence={c.confidence} grounding={g[`complaints[${i}].verbatim_quote`]} negated={c.negated} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? c.verbatim_quote : null)} />
            );
          })}
        </Section>

        <Section heading={SECTIONS[1].heading} sub={SECTIONS[1].sub}>
          {history.associated_symptoms.length === 0 && <p className="text-sm text-zinc-500">Nothing filed here.</p>}
          {history.associated_symptoms.map((a, i) => {
            const id = idFor("assoc", i);
            const st = reviewState[id]?.state ?? "unreviewed";
            return <FieldCard key={id} id={id} title={reviewState[id]?.editedValue ?? a.symptom_en} quote={a.verbatim_quote} quoteLang={a.quote_lang} confidence={a.confidence} grounding={g[`associated_symptoms[${i}].verbatim_quote`]} negated={a.negated} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? a.verbatim_quote : null)} />;
          })}
        </Section>

        <Section heading={SECTIONS[2].heading} sub={SECTIONS[2].sub}>
          {history.medications.length === 0 && <p className="text-sm text-zinc-500">The patient named no medicine.</p>}
          {history.medications.map((m, i) => {
            const id = idFor("med", i);
            const st = reviewState[id]?.state ?? "unreviewed";
            return <FieldCard key={id} id={id} title={reviewState[id]?.editedValue ?? m.name_en} quote={m.verbatim_quote} confidence={m.confidence} grounding={g[`medications[${i}].verbatim_quote`]} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? m.verbatim_quote : null)} />;
          })}
        </Section>

        <Section heading={SECTIONS[3].heading} sub={SECTIONS[3].sub}>
          {!history.allergies.mentioned ? (
            <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">The patient said nothing about allergies. Nothing was assumed.</p>
          ) : history.allergies.items.length === 0 ? (
            <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm text-zinc-700">Allergies were mentioned, but no specific allergen was named.</p>
          ) : (
            history.allergies.items.map((al, i) => {
              const id = idFor("allergy", i);
              const st = reviewState[id]?.state ?? "unreviewed";
              return <FieldCard key={id} id={id} title={al.name_en} quote={al.verbatim_quote} grounding={g[`allergies.items[${i}].verbatim_quote`]} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? al.verbatim_quote : null)} />;
            })
          )}
        </Section>

        <Section heading={SECTIONS[4].heading} sub={SECTIONS[4].sub}>
          {history.past_history_en ? (
            <FieldCard id="past_history" title={reviewState["past_history"]?.editedValue ?? history.past_history_en} quote={history.past_history_quote ?? ""} grounding={g["past_history_quote"]} state={reviewState["past_history"]?.state ?? "unreviewed"} onAccept={() => onAccept("past_history")} onEdit={(v) => onEdit("past_history", v)} onRemove={() => onRemove("past_history")} onUndo={() => onUndo("past_history")} onHover={(on) => onHoverQuote(on ? history.past_history_quote : null)} />
          ) : (
            <p className="text-sm text-zinc-500">The patient mentioned no past illness.</p>
          )}
        </Section>

        <Section heading={SECTIONS[5].heading} sub={SECTIONS[5].sub}>
          {history.red_flags.length === 0 && <p className="rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">No warning signs were spoken.</p>}
          {history.red_flags.map((r, i) => {
            const id = idFor("redflag", i);
            const st = reviewState[id]?.state ?? "unreviewed";
            return (
              <div key={id} className={`rounded-xl p-1 ${st === "unreviewed" ? "border border-red-200 bg-red-50/50" : "border border-transparent"}`}>
                <FieldCard id={id} title={reviewState[id]?.editedValue ?? r.flag_en} quote={r.verbatim_quote} grounding={g[`red_flags[${i}].verbatim_quote`]} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? r.verbatim_quote : null)} />
              </div>
            );
          })}
        </Section>

        {unmapped.length > 0 && (
          <Section heading={SECTIONS[6].heading} sub={SECTIONS[6].sub}>
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-sm text-amber-900">
              These words sounded important but did not fit any field. Decide where they belong, or remove them.
            </p>
            {unmapped.map((q, i) => {
              const id = idFor("unmapped", i);
              const st = reviewState[id]?.state ?? "unreviewed";
              return <FieldCard key={id} id={id} title={reviewState[id]?.editedValue ?? q} quote={q} grounding={g[`unmapped_important_quotes[${i}]`]} state={st} onAccept={() => onAccept(id)} onEdit={(v) => onEdit(id, v)} onRemove={() => onRemove(id)} onUndo={() => onUndo(id)} onHover={(on) => onHoverQuote(on ? q : null)} />;
            })}
          </Section>
        )}
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-4 border-t border-zinc-100 bg-white/95 px-4 py-3 backdrop-blur md:static md:mx-0 md:border-0 md:bg-transparent md:px-0 md:py-0">
        <button
          onClick={onSave}
          disabled={!canSave || saving}
          className="min-h-[48px] w-full rounded-xl bg-teal-700 px-5 py-3 text-base font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
        >
          {saving ? "Saving…" : canSave ? "Save visit record" : `Check all items to save (${checked} of ${total})`}
        </button>
        {!canSave && <p className="mt-1.5 text-center text-sm text-zinc-500">Accept, edit or remove every card. Nothing is saved until you say so.</p>}
      </div>
    </div>
  );
}
