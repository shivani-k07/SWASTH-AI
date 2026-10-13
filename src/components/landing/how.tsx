"use client";

import { useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { Mic, Languages, ScanLine, Stethoscope } from "lucide-react";
import { Reveal } from "./reveal";

const STEPS = [
  {
    icon: Mic,
    title: "Listen",
    body: "The patient speaks Hindi, Hinglish or Marwari. MediaRecorder captures it and converts to 16 kHz mono WAV in the browser — audio never touches disk.",
    token: "in-memory · never stored",
  },
  {
    icon: Languages,
    title: "Transcribe",
    body: "Sarvam saaras → Groq whisper-large-v3 → Web Speech, in that order. A 26-entry Marwari lexicon biases recognition without ever rewriting the patient's words.",
    token: "घणो → बहुत (a lot)",
  },
  {
    icon: ScanLine,
    title: "Extract + Ground",
    body: "An LLM writes a structured English history where every fact carries a verbatim_quote. The server re-checks each quote against the transcript — no quote, no fact.",
    token: "[1] “pet mein jalan hai”",
  },
  {
    icon: Stethoscope,
    title: "Doctor approves",
    body: "A clinician accepts, edits or removes every field. Each change is logged with a timestamp. Nothing is saved until the whole history is reviewed.",
    token: "Dr. ✓ approved",
  },
];

export function How() {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "end 0.55"],
  });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });

  return (
    <section id="how" className="relative border-t border-line/40 bg-navy py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="max-w-2xl">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            02 — How it works
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.4vw,3.1rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
            From a spoken sentence to a signed clinical history.
          </h2>
          <p className="mt-4 text-[16px] leading-[1.7] text-muted">
            Four steps, each one auditable. The system is the scribe — the doctor is
            always the author of record.
          </p>
        </Reveal>

        <div ref={ref} className="relative mt-14">
          {/* progress rail */}
          <div className="absolute left-[27px] top-2 hidden h-[calc(100%-1rem)] w-px bg-line md:left-0 md:top-[27px] md:block md:h-px md:w-full">
            <motion.div
              style={{ scaleX: progress }}
              className="h-full w-full origin-left bg-gradient-to-r from-butter to-butter-deep md:origin-left"
            />
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.title} delay={i * 0.08}>
                <div className="group relative h-full rounded-2xl border border-line/60 bg-surface/40 p-5 transition-all duration-300 hover:border-butter/30 hover:bg-surface/70">
                  <div className="flex items-center gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-line bg-navy text-butter transition-colors group-hover:border-butter/40">
                      <s.icon size={20} />
                    </span>
                    <span className="font-mono text-[11px] text-muted-dim">0{i + 1}</span>
                  </div>
                  <h3 className="mt-4 font-display text-[19px] font-semibold tracking-tight text-paper">
                    {s.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-muted">{s.body}</p>
                  <p className="mt-4 inline-block rounded-md border border-line/70 bg-ink/60 px-2 py-1 font-mono text-[11px] text-butter-tint">
                    {s.token}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
