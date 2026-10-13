"use client";

import { motion } from "motion/react";
import { X, Check, ArrowRight } from "lucide-react";
import { Reveal } from "./reveal";

const SWASTH_LINES = [
  { t: "Burning abdominal pain", n: 1 },
  { t: "Duration: three days", n: 2 },
  { t: "Worse at night", n: 3 },
  { t: "Dizziness (red flag)", n: 4 },
  { t: "Allergies: none mentioned by patient", n: 5 },
];

const LOST = ["burning character", "night-time pattern", "dizziness"];

export function Compare() {
  return (
    <section id="compare" className="relative border-t border-line/40 bg-navy py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            04 — Same patient, two notes
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
            What gets lost — and what we keep.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
          {/* rushed note */}
          <Reveal>
            <div className="h-full rounded-3xl border border-lost/30 bg-lost/[0.05] p-6">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-lost/15 text-lost">
                  <X size={18} />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-lost">
                  Typical rushed note
                </span>
              </div>
              <p className="mt-5 font-display text-[30px] font-semibold leading-tight text-paper">
                Abdominal pain.
              </p>
              <p className="mt-2 text-[13px] italic text-muted">
                Illustrative of what a rushed consult often records.
              </p>
              <div className="mt-6 space-y-2">
                {LOST.map((l) => (
                  <div key={l} className="flex items-center gap-2 text-[14px] text-lost/90">
                    <span className="h-px w-4 bg-lost/60" />
                    <span className="line-through decoration-lost/70">{l}</span>
                  </div>
                ))}
              </div>
              <p className="mt-6 text-[13px] text-muted">
                <span className="font-semibold text-lost">3 details lost.</span> The next
                clinician never learns it burns, flares at night, or that he gets dizzy.
              </p>
            </div>
          </Reveal>

          {/* arrow */}
          <Reveal delay={0.1} className="hidden lg:flex">
            <span className="grid h-12 w-12 place-items-center rounded-full border border-line bg-surface text-butter">
              <ArrowRight size={20} />
            </span>
          </Reveal>

          {/* swasth note */}
          <Reveal delay={0.12}>
            <div className="rim-butter relative h-full overflow-hidden rounded-3xl border border-butter/25 bg-surface/50 p-6">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-verified/15 text-verified">
                  <Check size={18} />
                </span>
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-verified">
                  SWASTH AI note
                </span>
              </div>

              <ul className="mt-5 space-y-2.5">
                {SWASTH_LINES.map((line, i) => (
                  <motion.li
                    key={line.n}
                    initial={{ opacity: 0, x: 12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ delay: 0.1 + i * 0.09, duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
                    className="flex items-start gap-2 text-[15px] leading-snug text-paper"
                  >
                    <span className="mt-[3px] text-butter">•</span>
                    <span className="flex-1">{line.t}</span>
                    <sup className="font-mono text-[10px] text-butter-tint">[{line.n}]</sup>
                  </motion.li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line/60 pt-4">
                <span className="rounded-full border border-verified/30 bg-verified/10 px-2.5 py-1 font-mono text-[11px] text-verified">
                  0 invented
                </span>
                <span className="rounded-full border border-line bg-ink/50 px-2.5 py-1 font-mono text-[11px] text-muted">
                  3 symptoms · 1 pattern · 1 red flag
                </span>
                <span className="rounded-full border border-butter/30 bg-butter/10 px-2.5 py-1 font-mono text-[11px] text-butter">
                  +4 details kept
                </span>
              </div>
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="mt-8 text-center">
          <p className="font-deva text-[18px] text-paper/85">
            “तीन दिन से पेट में जलन है, रात को ज़्यादा होती है, और चक्कर भी आते हैं।”
          </p>
          <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.16em] text-muted-dim">
            every fact traced · nothing added
          </p>
        </Reveal>
      </div>
    </section>
  );
}
