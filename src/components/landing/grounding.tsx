"use client";

import { useState } from "react";
import { motion } from "motion/react";
import { BadgeCheck, ShieldCheck, ScanSearch, Ban } from "lucide-react";
import { Reveal } from "./reveal";

type Status = "grounded" | "not_mentioned" | "rejected";
type Row = { n: number; en: string; quote: string | null; status: Status };

const ROWS: Row[] = [
  { n: 1, en: "Burning abdominal pain", quote: "pet mein jalan hai", status: "grounded" },
  { n: 2, en: "Duration · 3 days", quote: "Teen din se", status: "grounded" },
  { n: 3, en: "Pattern · worse at night", quote: "raat ko zyada hoti hai", status: "grounded" },
  { n: 4, en: "Red flag · dizziness", quote: "chakkar bhi aate hain", status: "grounded" },
  { n: 5, en: "Allergies · none mentioned", quote: null, status: "not_mentioned" },
  { n: 6, en: "Gastritis (a diagnosis)", quote: null, status: "rejected" },
];

const BADGES = [
  { icon: ScanSearch, label: "Every fact carries a quote" },
  { icon: Ban, label: "Never invents a symptom" },
  { icon: BadgeCheck, label: "Doctor approves before save" },
];

export function Grounding() {
  const [active, setActive] = useState<number | null>(null);

  return (
    <section id="grounding" className="relative border-t border-line/40 bg-ink py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            03 — The trust layer
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.6vw,3.3rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
            No quote, no fact.
          </h2>
          <p className="mt-4 text-[16px] leading-[1.7] text-muted">
            The server re-verifies every extracted field against the patient&apos;s exact
            words. Hover a field to trace it to its source — or watch a fabricated one
            get rejected.
          </p>
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="glass relative overflow-hidden rounded-3xl p-5 md:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                Case · OPD-4471 · Barmer
              </span>
              <motion.span
                initial={{ scale: 0.9, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
                className="inline-flex items-center gap-1.5 rounded-full border border-verified/40 bg-verified/10 px-3 py-1 text-[12px] font-semibold text-verified"
              >
                <ShieldCheck size={14} /> re-verified server-side
              </motion.span>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {/* left: structured english */}
              <div>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dim">
                  Structured history (English)
                </p>
                <ul className="space-y-1.5">
                  {ROWS.map((r) => {
                    const isActive = active === r.n;
                    const rejected = r.status === "rejected";
                    const silent = r.status === "not_mentioned";
                    return (
                      <li key={r.n}>
                        <div
                          onMouseEnter={() => setActive(r.n)}
                          onMouseLeave={() => setActive(null)}
                          className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-200 ${
                            rejected
                              ? "border-lost/40 bg-lost/5"
                              : isActive
                                ? "border-butter/40 bg-butter/5"
                                : "border-line/50 bg-navy/30"
                          } ${rejected && isActive ? "animate-microshake" : ""}`}
                        >
                          <span
                            className={`font-mono text-[11px] ${
                              rejected ? "text-lost" : isActive ? "text-butter" : "text-muted-dim"
                            }`}
                          >
                            [{r.n}]
                          </span>
                          <span
                            className={`flex-1 text-[14px] font-medium ${
                              rejected ? "text-lost line-through decoration-lost/60" : "text-paper"
                            }`}
                          >
                            {r.en}
                          </span>
                          {rejected && (
                            <span className="rounded-md bg-lost/15 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-lost">
                              rejected
                            </span>
                          )}
                          {silent && (
                            <span className="rounded-md border border-line px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted">
                              not inferred
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* right: verbatim quotes */}
              <div>
                <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dim">
                  Patient&apos;s verbatim words
                </p>
                <ul className="space-y-1.5">
                  {ROWS.map((r) => {
                    const isActive = active === r.n;
                    const rejected = r.status === "rejected";
                    return (
                      <li key={r.n}>
                        <div
                          onMouseEnter={() => setActive(r.n)}
                          onMouseLeave={() => setActive(null)}
                          className={`flex min-h-[46px] items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-200 ${
                            rejected
                              ? "border-lost/30 bg-lost/[0.04]"
                              : isActive
                                ? "border-butter-tint/40 bg-butter-tint/10"
                                : "border-line/40 bg-ink/40"
                          }`}
                        >
                          <span
                            className={`font-mono text-[11px] ${
                              rejected ? "text-lost" : isActive ? "text-butter" : "text-muted-dim"
                            }`}
                          >
                            [{r.n}]
                          </span>
                          {r.quote ? (
                            <span
                              className={`font-deva text-[15px] ${
                                isActive ? "text-butter-tint" : "text-paper/85"
                              }`}
                            >
                              “{r.quote}”
                            </span>
                          ) : rejected ? (
                            <span className="text-[13px] italic text-lost">
                              no supporting span in transcript
                            </span>
                          ) : (
                            <span className="text-[13px] italic text-muted">
                              patient said nothing — left blank, never assumed
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {BADGES.map((b, i) => (
            <Reveal key={b.label} delay={i * 0.08}>
              <div className="flex items-center gap-3 rounded-2xl border border-line/60 bg-surface/30 px-4 py-3.5">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-butter/10 text-butter">
                  <b.icon size={18} />
                </span>
                <span className="text-[14px] font-medium text-paper">{b.label}</span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
