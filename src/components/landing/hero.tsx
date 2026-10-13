"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { ArrowRight, ShieldCheck, Languages, BadgeCheck, Stethoscope } from "lucide-react";
import { MaskWords, Reveal } from "./reveal";

// cobe touches WebGL; load client-side only (hero is a client component, so
// ssr:false is valid here). Placeholder matches the aspect ratio to avoid CLS.
const Globe = dynamic(() => import("./globe").then((m) => m.Globe), {
  ssr: false,
  loading: () => <div className="relative aspect-square w-full max-w-[520px]" />,
});

const CHIPS = [
  { icon: ShieldCheck, label: "Audio never stored" },
  { icon: Languages, label: "Hindi · Hinglish · Marwari" },
  { icon: BadgeCheck, label: "0 invented fields" },
  { icon: Stethoscope, label: "Doctor-in-the-loop" },
];

function Waveform() {
  const bars = Array.from({ length: 34 });
  return (
    <div className="flex h-8 items-end gap-[3px]" aria-hidden>
      {bars.map((_, i) => (
        <motion.span
          key={i}
          className="w-[3px] rounded-full bg-butter/70"
          initial={{ height: 4 }}
          animate={{ height: [4, 6 + ((i * 7) % 22), 4] }}
          transition={{
            duration: 1.6 + (i % 5) * 0.18,
            repeat: Infinity,
            ease: "easeInOut",
            delay: i * 0.03,
          }}
        />
      ))}
    </div>
  );
}

export function Hero() {
  return (
    <section
      id="top"
      className="relative overflow-hidden bg-navy pt-28 pb-16 md:pt-36 md:pb-24"
    >
      {/* ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 0%, #122340 0%, #0a1730 45%, #050b18 100%)",
        }}
      />
      <div
        aria-hidden
        className="animate-aurora pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-[120px]"
        style={{
          background:
            "radial-gradient(closest-side, rgba(255,214,92,0.20), rgba(39,64,127,0.18), transparent)",
        }}
      />
      <div aria-hidden className="grid-fade pointer-events-none absolute inset-0 opacity-70" />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-5 md:grid-cols-12 md:gap-6">
        {/* copy */}
        <div className="md:col-span-7">
          <Reveal y={16}>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/60 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-verified" />
              Aayu 2026 · Jodhpur · PS T04
            </span>
          </Reveal>

          <h1 className="mt-5 font-display text-[clamp(3.2rem,9vw,6rem)] font-bold leading-[0.95] tracking-[-0.04em] text-paper">
            <MaskWords text="SWASTH AI" />
          </h1>
          <p className="mt-2 font-display text-[clamp(1.35rem,3.4vw,2.1rem)] font-semibold leading-snug tracking-[-0.02em]">
            <MaskWords text="Every word matters." delay={0.2} wordClassName="text-gradient-butter" />
          </p>

          <Reveal delay={0.45}>
            <p className="mt-5 max-w-[52ch] text-[18px] leading-[1.6] text-paper">
              Speak in your own language. Your doctor gets a clear, verified record.
            </p>
            <p className="font-deva mt-2 max-w-[52ch] text-[16px] leading-[1.7] text-muted">
              अपनी भाषा में बोलिए। डॉक्टर को साफ़ और जाँचा हुआ रिकॉर्ड मिलेगा।
            </p>
          </Reveal>

          <Reveal delay={0.6} className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/studio"
              className="sheen group inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#0f766e] px-6 py-3 text-[16px] font-semibold text-white transition-colors hover:bg-[#0d9488] active:scale-[0.98]"
            >
              Start a consultation
              <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/studio?demo=1"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-butter/70 px-6 py-3 text-[16px] font-semibold text-butter transition-colors hover:bg-butter/10"
            >
              Try Demo Mode
            </Link>
          </Reveal>

          <Reveal delay={0.7} className="mt-9 flex items-center gap-5">
            <Waveform />
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-dim">
              listening…
            </span>
          </Reveal>

          <Reveal delay={0.75} className="mt-6 flex flex-wrap gap-2">
            {CHIPS.map((c) => (
              <span
                key={c.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-navy/50 px-3 py-1.5 text-[12px] font-medium text-muted"
              >
                <c.icon size={14} className="text-butter" />
                {c.label}
              </span>
            ))}
          </Reveal>
        </div>

        {/* globe */}
        <div className="md:col-span-5">
          <Reveal delay={0.35} y={0} className="flex justify-center md:justify-end">
            <div className="relative w-full max-w-[520px]">
              <Globe className="w-full" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
                <span className="rounded-full border border-line bg-ink/70 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-dim backdrop-blur">
                  drag to spin · Barmer → Jodhpur → Delhi
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
