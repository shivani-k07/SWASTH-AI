import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { HistorySchema } from "@/lib/extract/schema";
import * as store from "@/lib/store";

export const runtime = "nodejs";

const CreateBody = z.object({
  patientToken: z.string().max(50).optional(),
  transcript: z.string().max(4000),
  history: HistorySchema,
  stats: z.object({ totalQuotes: z.number(), grounded: z.number(), remapped: z.number(), failed: z.number() }).optional(),
});

export async function GET() {
  try {
    return NextResponse.json({ ok: true as const, sessions: store.listSessions() });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = CreateBody.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") }, { status: 400 });

    const now = new Date().toISOString();
    const id = `sw-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
    const session: import("@/lib/store").StoredSession = {
      id,
      patientToken: parsed.data.patientToken ?? "",
      transcript: parsed.data.transcript,
      history: parsed.data.history,
      stats: parsed.data.stats ?? { totalQuotes: 0, grounded: 0, remapped: 0, failed: 0 },
      reviewLog: [{ at: now, actor: "AI", action: "extracted", detail: `Draft from transcript (${parsed.data.transcript.length} chars)`, patientToken: parsed.data.patientToken }],
      createdAt: now,
      updatedAt: now,
      status: "draft",
    };
    store.saveSession(session);
    return NextResponse.json({ ok: true as const, session });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message ?? "Save failed" }, { status: 500 });
  }
}
