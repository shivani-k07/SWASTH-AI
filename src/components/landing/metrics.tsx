"use client";

import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { Reveal } from "./reveal";

function CountUp({
  to,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 950,
}: {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVal(to);
      return;
    }
    let raf = 0;
    let start = 0;
    const step = (t: number) => {
      if (!start) start = t;
      const p = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4); // easeOutQuart
      setVal(to * eased);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, to, duration]);

  return (
    <span ref={ref} className="font-mono tabular-nums">
      {prefix}
      {val.toFixed(decimals)}
      {suffix}
    </span>
  );
}

const STATS = [
  { to: 100, suffix: "%", label: "demo facts grounded", sub: "quote verified against transcript" },
  { to: 0, label: "invented fields", sub: "symptoms, meds or allergies never said" },
  { to: 5, suffix: "/5", label: "grounding self-tests", sub: "exact · punctuation · fuzzy · missing · Devanagari" },
  { to: 0.82, decimals: 2, prefix: "≥", label: "span-match threshold", sub: "fuzzy matches always labelled auto-matched" },
  { to: 26, label: "Marwari glosses", sub: "Rajasthani → Hindi, quote stays verbatim" },
  { to: 3, label: "languages", sub: "Hindi · Hinglish · Marwari-influenced" },
];

export function Metrics() {
  return (
    <section id="metrics" className="relative border-t border-line/40 bg-ink py-24 md:py-28">
      <div className="mx-auto max-w-6xl px-5">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
            05 — Measured, not claimed
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-bold leading-[1.05] tracking-[-0.03em] text-paper">
            Faithfulness you can check.
          </h2>
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <div className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-line/60 bg-line/40 sm:grid-cols-2 lg:grid-cols-3">
            {STATS.map((s) => (
              <div key={s.label} className="group bg-ink p-7 transition-colors hover:bg-navy/60">
                <p className="font-display text-[clamp(2.6rem,6vw,3.6rem)] font-bold leading-none tracking-tight text-butter">
                  <CountUp
                    to={s.to}
                    decimals={(s as { decimals?: number }).decimals ?? 0}
                    prefix={(s as { prefix?: string }).prefix ?? ""}
                    suffix={s.suffix ?? ""}
                  />
                </p>
                <p className="mt-3 text-[15px] font-semibold text-paper">{s.label}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.sub}</p>
              </div>
            ))}
          </div>
        </Reveal>

        <Reveal delay={0.15} className="mt-5 text-center">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dim">
            figures from the bundled grounding self-test &amp; demo set — no marketing math
          </p>
        </Reveal>
      </div>
    </section>
  );
}
