"use client";

import Link from "next/link";
import { ArrowRight, Lock, UserCheck, ScrollText } from "lucide-react";
import { Reveal } from "./reveal";

const PRIVACY = [
  {
    icon: Lock,
    title: "Audio never stored",
    body: "Voice is processed in memory and discarded. No raw audio is written to disk or a database.",
  },
  {
    icon: UserCheck,
    title: "Doctor-in-the-loop",
    body: "Nothing is saved until a clinician accepts, edits or removes every field. Each change is logged.",
  },
  {
    icon: ScrollText,
    title: "Consent first",
    body: "A consent gate explains third-party processing. Designed around the principles of India's DPDP Act 2023.",
  },
];

export function Cta() {
  return (
    <section id="cta" className="relative overflow-hidden border-t border-line/40 bg-navy py-24 md:py-32">
      {/* privacy band */}
      <div className="mx-auto max-w-6xl px-5">
        <div className="grid gap-4 md:grid-cols-3">
          {PRIVACY.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.08}>
              <div className="h-full rounded-2xl border border-line/60 bg-surface/30 p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-butter/10 text-butter">
                  <p.icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-semibold text-paper">{p.title}</h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-muted">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>

      {/* breathing glow */}
      <div
        aria-hidden
        className="animate-breathe pointer-events-none absolute left-1/2 top-[70%] h-[420px] w-[720px] -translate-x-1/2 rounded-full blur-[110px]"
        style={{
          background: "radial-gradient(closest-side, rgba(255,214,92,0.22), transparent)",
        }}
      />

      <div className="relative mx-auto mt-20 max-w-3xl px-5 text-center">
        <Reveal>
          <h2 className="font-display text-[clamp(2.2rem,5.4vw,3.8rem)] font-bold leading-[1.03] tracking-[-0.035em] text-paper">
            Give the clinic the <span className="text-gradient-butter">whole story.</span>
          </h2>
          <p className="mx-auto mt-5 max-w-[52ch] text-[17px] leading-[1.65] text-muted">
            Open the studio, pick a demo patient or record your own voice, and watch a
            grounded, doctor-ready history appear — every field traced to the patient&apos;s
            words.
          </p>
        </Reveal>

        <Reveal delay={0.12} className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/studio"
            className="sheen group inline-flex items-center gap-2 rounded-xl bg-butter px-7 py-4 text-[16px] font-semibold text-ink transition-transform hover:bg-butter-soft active:scale-[0.98]"
          >
            Launch the live demo
            <ArrowRight size={19} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
          <a
            href="#how"
            className="inline-flex items-center gap-2 rounded-xl border border-line bg-surface/40 px-7 py-4 text-[16px] font-semibold text-paper transition-colors hover:border-butter/40 hover:bg-surface/70"
          >
            How it works
          </a>
        </Reveal>

        <Reveal delay={0.2} className="mt-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-dim">
            Team MAVERICKS · Aayu 2026 · Jodhpur · Problem Statement T04
          </p>
        </Reveal>
      </div>
    </section>
  );
}
