// In-memory server store for hackathon — no DB. Single process, demo only.
// Data lives as long as the server process; Reset clears it.

import type { History } from "@/lib/extract/schema";

// Lightweight session type compatible with new Phase-4 HistorySchema
export type ReviewLogEntry = { at: string; actor: "AI" | "Dr."; action: string; detail?: string; patientToken?: string };

export type StoredSession = {
  id: string;
  patientToken: string;
  transcript: string;
  history: History & { _grounding?: Record<string, unknown> };
  stats: { totalQuotes: number; grounded: number; remapped: number; failed: number };
  reviewLog: ReviewLogEntry[];
  createdAt: string;
  updatedAt: string;
  status: "draft" | "saved";
};

const sessions = new Map<string, StoredSession>();

export function listSessions(): StoredSession[] {
  return [...sessions.values()].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
}

export function getSession(id: string): StoredSession | undefined {
  return sessions.get(id);
}

export function saveSession(s: StoredSession): StoredSession {
  sessions.set(s.id, s);
  return s;
}

export function deleteSession(id: string): boolean {
  return sessions.delete(id);
}

export function clearAll(): void {
  sessions.clear();
}
