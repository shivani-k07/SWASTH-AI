"use client";

import { useState } from "react";
import type { ReviewLogEntry } from "@/lib/store";

export function AuditLog({ entries }: { entries: ReviewLogEntry[] }) {
  const [open, setOpen] = useState(false);
  if (entries.length === 0) return <p className="text-xs text-zinc-500">No edits yet — review actions appear here with timestamps.</p>;
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white">
      <button onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-left">
        <h3 className="text-sm font-semibold text-zinc-900">Audit trail · {entries.length} events</h3>
        <span className="text-xs text-zinc-500">{open ? "Hide" : "Show"}</span>
      </button>
      {open && (
        <ol className="border-t border-zinc-100 px-4 py-3 space-y-1.5">
          {entries.map((a, i) => (
            <li key={i} className="flex gap-2 text-xs text-zinc-700">
              <span className="font-mono text-zinc-500">{new Date(a.at).toLocaleTimeString()}</span>
              <span className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold ${a.actor === "Dr." ? "bg-teal-50 text-teal-800 border border-teal-200" : "bg-zinc-100 text-zinc-700"}`}>{a.actor}</span>
              <span>{a.action}{a.detail ? ` — ${a.detail}` : ""}{a.patientToken ? ` · ${a.patientToken}` : ""}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
