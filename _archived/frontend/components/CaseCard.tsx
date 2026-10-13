import type { CaseSummary } from "@/lib/types";
import { UrgencyBadge } from "./UrgencyBadge";

export function CaseCard({
  caseSummary,
  onSelect,
}: {
  caseSummary: CaseSummary;
  onSelect: (id: string) => void;
}) {
  const time = new Date(caseSummary.created_at).toLocaleTimeString();
  return (
    <button
      onClick={() => onSelect(caseSummary.case_id ?? (caseSummary as any).id)}
      className="w-full rounded-lg border border-slate-800 bg-slate-900/60 p-4 text-left transition hover:border-slate-600 hover:bg-slate-900"
    >
      <div className="flex items-center justify-between">
        <UrgencyBadge urgency={caseSummary.urgency} />
        <span className="text-xs text-slate-500">{time}</span>
      </div>
      <p className="mt-2 line-clamp-2 text-sm text-slate-300">
        {caseSummary.transcript || "(no transcript)"}
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        {(caseSummary.symptoms || []).slice(0, 3).map((s) => (
          <span
            key={s}
            className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300"
          >
            {s}
          </span>
        ))}
      </div>
    </button>
  );
}
