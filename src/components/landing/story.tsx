"use client";

import { motion } from "motion/react";
import { Reveal } from "./reveal";
import { Quote, ArrowDown } from "lucide-react";

const FACTS = [
  { id: 1, label: "Burning abdominal pain", quote: "pet mein jalan hai", tone: "text-butter" },
  { id: 2, label: "Worse at night", quote: "raat ko zyada hoti hai", tone: "text-butter" },
  { id: 3, label: "Dizziness", quote: "chakkar bhi aate hain", tone: "text-butter" },
];

export function Story() {
  return (
    <section id="story" className="relative border-t border-line/40 bg-ink py-24 md:py-32">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 lg:grid-cols-12">
        {/* sticky left */}
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Reveal>
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                01 — The problem
              </span>
              <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
                A farmer near Barmer tells the resident doctor…
              </h2>
              <p className="mt-5 max-w-[46ch] text-[16px] leading-[1.7] text-muted">
                The resident is from Kerala and catches maybe half of it. The history he
                types in English reads{" "}
                <span className="font-medium text-lost">&ldquo;abdominal pain.&rdquo;</span>{" "}
                The burning, the night-time pattern and the dizziness are all lost in
                translation.
              </p>
            </Reveal>

            <Reveal delay={0.15} className="mt-8 flex items-center gap-2 text-muted-dim">
              <ArrowDown size={16} className="animate-float-y text-butter" />
              <span className="font-mono text-[11px] uppercase tracking-[0.14em]">
                scroll — what SWASTH AI keeps
              </span>
            </Reveal>
          </div>
        </div>

        {/* right: transcript + facts */}
        <div className="lg:col-span-7">
          <Reveal>
            <div className="glass rounded-3xl p-6 md:p-8">
              <div className="flex items-center gap-2 text-muted">
                <Quote size={16} className="text-butter" />
                <span className="font-mono text-[11px] uppercase tracking-[0.16em]">
                  Patient · Marwari-accented Hindi
                </span>
              </div>

              <p className="mt-5 font-deva text-[22px] leading-[1.9] text-paper md:text-[26px]">
                &ldquo;तीन दिन से पेट में जलन है, रात को ज़्यादा होती है, और चक्कर भी आते हैं।&rdquo;
              </p>

              <p className="mt-4 text-[17px] leading-[1.85] text-paper/90">
                &ldquo;Teen din se{" "}
                <mark className="rounded bg-butter-tint/15 px-1 text-butter-tint">pet mein jalan hai</mark>,{" "}
                <mark className="rounded bg-butter-tint/15 px-1 text-butter-tint">raat ko zyada hoti hai</mark>,
                aur{" "}
                <mark className="rounded bg-butter-tint/15 px-1 text-butter-tint">chakkar bhi aate hain</mark>.&rdquo;
              </p>

              <div className="mt-7 grid gap-2.5 sm:grid-cols-3">
                {FACTS.map((f, i) => (
                  <motion.div
                    key={f.id}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: "-60px" }}
                    transition={{ delay: 0.1 + i * 0.09, duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
                    className="rounded-xl border border-line/70 bg-navy/50 p-3.5"
                  >
                    <span className="font-mono text-[11px] text-verified">[{f.id}] kept</span>
                    <p className={`mt-1 text-[14px] font-semibold ${f.tone}`}>{f.label}</p>
                    <p className="mt-0.5 font-deva text-[12px] text-muted">&ldquo;{f.quote}&rdquo;</p>
                  </motion.div>
                ))}
              </div>

              <div className="mt-6 flex items-start gap-3 rounded-xl border border-lost/30 bg-lost/5 p-4">
                <span className="mt-0.5 font-mono text-[11px] text-lost">✕ dropped</span>
                <p className="text-[14px] leading-relaxed text-muted">
                  A rushed single-line note records only{" "}
                  <span className="font-semibold text-lost line-through decoration-lost/70">
                    abdominal pain
                  </span>{" "}
                  — losing the burning character, the nocturnal pattern and the dizziness
                  red flag.
                </p>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
