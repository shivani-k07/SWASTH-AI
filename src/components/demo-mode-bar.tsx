"use client";

export function DemoModeBar({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <div className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-center text-xs font-semibold tracking-wide text-amber-900" role="status">
      DEMO MODE — sample patients enabled, network optional
    </div>
  );
}
