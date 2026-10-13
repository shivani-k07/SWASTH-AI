import Link from "next/link";
import { Activity } from "lucide-react";

const LINKS = [
  { href: "#story", label: "The problem" },
  { href: "#how", label: "How it works" },
  { href: "#grounding", label: "Grounding" },
  { href: "#compare", label: "Two notes" },
  { href: "#metrics", label: "Metrics" },
];

const LANGS = ["हिंदी", "Hinglish", "मारवाड़ी"];

export function Footer() {
  return (
    <footer className="border-t border-line/50 bg-ink">
      <div className="mx-auto max-w-6xl px-5 py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          {/* brand */}
          <div>
            <Link href="#top" className="flex items-center gap-2 text-paper">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-butter text-ink">
                <Activity size={18} strokeWidth={2.4} />
              </span>
              <span className="font-display text-[15px] font-bold tracking-tight">
                SWASTH<span className="text-butter">AI</span>
              </span>
            </Link>
            <p className="mt-4 max-w-[38ch] text-[14px] leading-relaxed text-muted">
              Turn what the patient says into what the clinician needs — grounded,
              verifiable, and never invented.
            </p>

            {/* language badges */}
            <div className="mt-5 flex flex-wrap gap-2">
              {LANGS.map((l) => (
                <span
                  key={l}
                  className="font-deva rounded-lg border border-line/70 bg-surface/30 px-3 py-1.5 text-[12px] text-muted transition-colors hover:border-butter/40 hover:text-butter"
                >
                  {l}
                </span>
              ))}
            </div>
          </div>

          {/* nav */}
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-dim">
              Explore
            </h3>
            <ul className="mt-4 space-y-2.5">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    className="text-[14px] text-muted transition-colors hover:text-butter"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* launch */}
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted-dim">
              Try it
            </h3>
            <p className="mt-4 text-[14px] leading-relaxed text-muted">
              Open the studio for a live, synthetic demo — no real patient data.
            </p>
            <Link
              href="/studio"
              className="sheen mt-4 inline-flex items-center rounded-xl bg-butter px-5 py-2.5 text-[14px] font-semibold text-ink transition-colors hover:bg-butter-soft"
            >
              Open studio
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line/40 pt-6 text-[12px] text-muted-dim md:flex-row md:items-center md:justify-between">
          <p className="font-mono tracking-tight">
            Built at Aayu 2026, Jodhpur · Team MAVERICKS · Problem Statement T04
          </p>
          <p className="max-w-[52ch]">
            Synthetic demo — no real patient data. Not a medical device; a clinician
            always reviews and approves every field.
          </p>
        </div>
      </div>
    </footer>
  );
}
