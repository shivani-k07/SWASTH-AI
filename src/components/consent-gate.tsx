"use client";

import { useState } from "react";
import { ShieldCheck, UserCheck, Hand } from "lucide-react";

type Props = {
  onBeginSession: (token: string) => void;
  onDemoMode: (token: string) => void;
};

const POINTS = [
  { icon: ShieldCheck, text: "Your voice is not stored. It is processed in memory and discarded." },
  { icon: UserCheck, text: "A doctor approves everything before it is saved." },
  { icon: Hand, text: "You can stop at any time." },
];

export function ConsentGate({ onBeginSession, onDemoMode }: Props) {
  const [token, setToken] = useState("");

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm md:p-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 md:text-3xl">
        Before we listen
      </h1>
      <p className="mt-2 text-base leading-6 text-zinc-600">
        We will turn what the patient says into a clear record for the doctor.
      </p>

      <ul className="mt-5 space-y-3">
        {POINTS.map((p) => (
          <li key={p.text} className="flex items-start gap-3">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
              <p.icon size={17} />
            </span>
            <span className="text-base leading-6 text-zinc-800">{p.text}</span>
          </li>
        ))}
      </ul>

      <label htmlFor="patient-token" className="mt-6 block text-sm font-semibold text-zinc-700">
        Patient token (optional)
      </label>
      <input
        id="patient-token"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="e.g. OPD-4471"
        className="mt-1 w-full rounded-xl border border-zinc-300 bg-white px-3 py-2.5 text-base text-zinc-900 placeholder:text-zinc-400 outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-700/20"
      />

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <button
          onClick={() => onBeginSession(token.trim())}
          className="min-h-[48px] flex-1 rounded-xl bg-teal-700 px-5 py-2.5 text-base font-semibold text-white hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        >
          Begin Session
        </button>
        <button
          onClick={() => onDemoMode(token.trim())}
          className="min-h-[48px] flex-1 rounded-xl border border-amber-300 bg-amber-50 px-5 py-2.5 text-base font-semibold text-amber-900 hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
        >
          Demo Mode
        </button>
      </div>

      <p className="mt-4 text-center text-xs leading-5 text-zinc-500">
        Complies with India&apos;s DPDP Act 2023 consent principles. Synthetic demo — no real
        patient data.
      </p>
    </div>
  );
}
