"use client";

export function LanguageBadges({ language }: { language: string }) {
  const normalized = language.toLowerCase();
  const badges: { label: string; active: boolean }[] = [
    { label: "Hindi", active: normalized.includes("hi") || normalized === "mixed" },
    { label: "Hinglish", active: normalized.includes("hing") || normalized === "mixed" },
    { label: "Marwari", active: normalized.includes("marw") || normalized === "mixed" || normalized.includes("marwari") },
  ];
  return (
    <div className="flex flex-wrap gap-1.5" aria-label="Language mix">
      {badges.map((b) => (
        <span
          key={b.label}
          className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${b.active ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200 bg-white text-zinc-500"}`}
        >
          {b.label}
        </span>
      ))}
      <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs text-zinc-600">{language}</span>
    </div>
  );
}
