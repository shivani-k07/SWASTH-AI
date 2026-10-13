import type { Urgency } from "@/lib/types";
import { URGENCY_LABELS } from "@/lib/types";

export function UrgencyBadge({ urgency }: { urgency: Urgency }) {
  const cls =
    urgency === "emergency"
      ? "bg-red-600"
      : urgency === "urgent"
      ? "bg-amber-600"
      : "bg-green-600";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white ${cls}`}
    >
      {URGENCY_LABELS[urgency]}
    </span>
  );
}
