"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Activity } from "lucide-react";

const LINKS = [
  { href: "#story", label: "The problem" },
  { href: "#how", label: "How it works" },
  { href: "#grounding", label: "Grounding" },
  { href: "#compare", label: "Two notes" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [lastY, setLastY] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      setHidden(y > 320 && y > lastY);
      setLastY(y);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [lastY]);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: hidden ? -96 : 0, opacity: 1 }}
      transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-4"
    >
      <nav
        className={`flex w-full max-w-5xl items-center justify-between gap-4 rounded-2xl border border-line/70 px-4 transition-all duration-300 ${
          scrolled ? "glass h-14 py-0" : "h-16 bg-navy/40 py-0 backdrop-blur-md"
        }`}
      >
        <a href="#top" className="flex items-center gap-2 text-paper">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-butter text-ink">
            <Activity size={18} strokeWidth={2.4} />
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight">
            SWASTH<span className="text-butter">AI</span>
          </span>
        </a>

        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="group relative rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:text-paper"
            >
              {l.label}
              <span className="absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-butter transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
        </div>

        <Link
          href="/studio"
          className="sheen rounded-xl bg-butter px-4 py-2 text-[13px] font-semibold text-ink transition-colors hover:bg-butter-soft"
        >
          Open studio
        </Link>
      </nav>
    </motion.header>
  );
}
