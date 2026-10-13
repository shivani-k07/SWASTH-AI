import type { CaseSummary } from "@/lib/types";
import { UrgencyBadge } from "./UrgencyBadge";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </h3>
      {children}
    </div>
  );
}

export function CaseDetail({
  caseSummary,
  onStart,
}: {
  caseSummary: CaseSummary | null;
  onStart: (id: string) => void;
}) {
  if (!caseSummary) {
    return (
      <div className="flex h-full items-center justify-center text-slate-500">
        Select a case to view details
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <UrgencyBadge urgency={caseSummary.urgency} />
        <span className="text-xs text-slate-500">
          {caseSummary.patient_phone}
        </span>
      </div>

      <Section title="Patient Transcript">
        <p className="text-sm text-slate-200">
          {caseSummary.transcript || "(no transcript)"}
        </p>
      </Section>

      <Section title="Symptoms">
        <div className="flex flex-wrap gap-1">
          {(caseSummary.symptoms || []).map((s) => (
            <span
              key={s}
              className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-200"
            >
              {s}
            </span>
          ))}
        </div>
      </Section>

      <Section title="Differential Diagnosis">
        <ul className="list-inside list-disc text-sm text-slate-200">
          {(caseSummary.differentials || []).map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
      </Section>

      <Section title="Recommended Action">
        <p className="text-sm font-medium text-slate-100">
          {caseSummary.recommended_action.replace(/_/g, " ")}
        </p>
        <p className="mt-2 text-sm text-slate-300">{caseSummary.response_text}</p>
      </Section>

      <Section title="ICMR Citations">
        {(caseSummary.icmr_citations || []).length === 0 ? (
          <p className="text-sm text-slate-500">No citations retrieved</p>
        ) : (
          <ul className="space-y-2">
            {(caseSummary.icmr_citations || []).map((c, i) => (
              <li key={i} className="text-sm">
                <a
                  href={c.url || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sky-400 hover:underline"
                >
                  {c.title} / {c.section}
                </a>
                {c.page ? (
                  <span className="text-slate-500"> (p. {c.page})</span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Red Flags">
        {(caseSummary.red_flags || []).length === 0 ? (
          <p className="text-sm text-slate-500">None detected</p>
        ) : (
          <ul className="list-inside list-disc text-sm text-red-300">
            {(caseSummary.red_flags || []).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
      </Section>

      {caseSummary.status !== "completed" && (
        <button
          onClick={() => onStart(caseSummary.case_id || (caseSummary as any).id)}
          className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500"
        >
          Start Teleconsult
        </button>
      )}
    </div>
  );
}
