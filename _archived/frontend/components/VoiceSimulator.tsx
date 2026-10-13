"use client";

import { useState } from "react";
import { submitTriage } from "@/lib/api";

const SAMPLES = [
  "Mere bacche ko bukhar hai aur pet pe daane hain.",
  "Mujhe seene mein dard aur saans lene mein takleef hai.",
  "Halki khansi aur jukham hai, bukhar nahi hai.",
  "Pregnant hoon aur pet mein tez dard ho raha hai.",
];

export function VoiceSimulator({
  onProcessed,
}: {
  onProcessed: () => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run(transcript: string) {
    if (!transcript.trim()) return;
    setLoading(true);
    setError("");
    try {
      await submitTriage(transcript);
      setText("");
      onProcessed();
    } catch (e) {
      setError("Triage failed. Is the backend running with API keys?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-900/40 p-4">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        Simulate Patient Voice Note (Hindi)
      </h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={2}
        placeholder="Type Hindi/English symptom text to simulate a voice note..."
        className="w-full rounded-md border border-slate-700 bg-slate-950 p-2 text-sm text-slate-100 outline-none focus:border-sky-500"
      />
      <button
        disabled={loading}
        onClick={() => run(text)}
        className="mt-2 w-full rounded-md bg-emerald-600 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
      >
        {loading ? "Processing..." : "Send Voice Note"}
      </button>
      {error && <p className="mt-2 text-xs text-red-400">{error}</p>}

      <div className="mt-3 space-y-1">
        <p className="text-[10px] uppercase text-slate-500">Quick samples</p>
        {SAMPLES.map((s) => (
          <button
            key={s}
            onClick={() => run(s)}
            disabled={loading}
            className="block w-full truncate rounded border border-slate-800 px-2 py-1 text-left text-xs text-slate-300 hover:bg-slate-800"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}
