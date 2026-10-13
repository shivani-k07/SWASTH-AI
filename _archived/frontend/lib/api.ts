import type { CaseSummary } from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function fetchCases(status?: string): Promise<CaseSummary[]> {
  const url = status ? `${API_URL}/cases?status=${status}` : `${API_URL}/cases`;
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load cases");
  return res.json();
}

export async function fetchCase(id: string): Promise<CaseSummary> {
  const res = await fetch(`${API_URL}/cases/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to load case");
  return res.json();
}

export async function submitTriage(transcript: string): Promise<CaseSummary> {
  const res = await fetch(`${API_URL}/triage/text`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, patient_phone: "demo", language: "hi-IN" }),
  });
  if (!res.ok) throw new Error("Triage failed");
  return res.json();
}

/**
 * Lightweight realtime simulation. In production this connects to Supabase
 * Realtime / WebSocket. Here we poll the API so the demo works with no DB.
 */
export function subscribeCases(onUpdate: (cases: CaseSummary[]) => void): () => void {
  let active = true;
  const tick = async () => {
    if (!active) return;
    try {
      const cases = await fetchCases();
      onUpdate(cases);
    } catch {
      // ignore network errors during polling
    }
  };
  tick();
  const interval = setInterval(tick, 4000);
  return () => {
    active = false;
    clearInterval(interval);
  };
}
