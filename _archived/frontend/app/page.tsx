"use client";

import { useCallback, useEffect, useState } from "react";
import type { CaseSummary } from "@/lib/types";
import { fetchCase, subscribeCases } from "@/lib/api";
import { CaseCard } from "@/components/CaseCard";
import { CaseDetail } from "@/components/CaseDetail";
import { VoiceSimulator } from "@/components/VoiceSimulator";

export default function DashboardPage() {
  const [cases, setCases] = useState<CaseSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<CaseSummary | null>(null);

  useEffect(() => {
    const unsub = subscribeCases(setCases);
    return unsub;
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    fetchCase(selectedId).then((c) => {
      if (active) setSelected(c);
    });
    return () => {
      active = false;
    };
  }, [selectedId, cases]);

  const refresh = useCallback(() => {
    fetchCase(selectedId!).then(setSelected).catch(() => {});
  }, [selectedId]);

  const startTeleconsult = useCallback(
    async (id: string) => {
      await fetch(`http://localhost:8000/cases/${id}/complete`, {
        method: "POST",
      }).catch(() => {});
      refresh();
    },
    [refresh]
  );

  const total = cases.length;
  const emergency = cases.filter((c) => c.urgency === "emergency").length;
  const urgent = cases.filter((c) => c.urgency === "urgent").length;

  return (
    <main className="min-h-screen">
      <header className="border-b border-slate-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-white">
              Swasth<span className="text-emerald-400">AI</span>
            </h1>
            <p className="text-xs text-slate-400">
              Voice-first multi-agent health triage for rural India
            </p>
          </div>
          <div className="flex gap-4 text-center">
            <Stat label="Cases" value={total} />
            <Stat label="Emergency" value={emergency} color="text-red-400" />
            <Stat label="Urgent" value={urgent} color="text-amber-400" />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 p-6 lg:grid-cols-[320px_360px_1fr]">
        <div className="space-y-3">
          <VoiceSimulator onProcessed={() => setSelectedId(null)} />
          <p className="px-1 text-xs text-slate-500">
            Live case queue updates in real time.
          </p>
        </div>

        <div className="space-y-3 overflow-y-auto" style={{ maxHeight: "80vh" }}>
          {cases.map((c, idx) => (
            <CaseCard key={c.case_id || (c as any).id || `case-${idx}`} caseSummary={c} onSelect={setSelectedId} />
          ))}
          {cases.length === 0 && (
            <p className="text-sm text-slate-500">
              No cases yet. Send a simulated voice note.
            </p>
          )}
        </div>

        <div className="overflow-y-auto" style={{ maxHeight: "80vh" }}>
          <CaseDetail caseSummary={selected} onStart={startTeleconsult} />
        </div>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  color = "text-white",
}: {
  label: string;
  value: number;
  color?: string;
}) {
  return (
    <div>
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      <p className="text-[10px] uppercase text-slate-500">{label}</p>
    </div>
  );
}
