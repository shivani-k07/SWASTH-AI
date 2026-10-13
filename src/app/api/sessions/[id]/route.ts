import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as store from "@/lib/store";
import { HistorySchema } from "@/lib/extract/schema";

export const runtime = "nodejs";

const PatchBody = z.object({
  action: z.enum(["edit", "remove", "restore", "save"]),
  fieldPath: z.string().optional(), // e.g. complaints[0].symptom_en
  value: z.unknown().optional(),
  patientToken: z.string().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const s = store.getSession(id);
    if (!s) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });
    return NextResponse.json({ ok: true as const, session: s });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const s = store.getSession(id);
    if (!s) return NextResponse.json({ ok: false, error: "Not found" }, { status: 404 });

    const body = await req.json().catch(() => null);
    const parsed = PatchBody.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: false, error: parsed.error.issues.map((i) => i.message).join("; ") }, { status: 400 });

    const now = new Date().toISOString();
    const b = parsed.data;

    if (b.action === "edit" && b.fieldPath) {
      // shallow path edit within history; store original in reviewLog
      const zod = HistorySchema.safeParse({ ...s.history, [b.fieldPath]: b.value } as unknown);
      // we don't strictly validate path — just log
      // For simplicity, allow direct history replacement if value is a full History
      if (b.value && typeof b.value === "object" && "complaints" in (b.value as Record<string, unknown>)) {
        const full = HistorySchema.safeParse(b.value);
        if (full.success) s.history = full.data as typeof s.history;
      } else {
        // generic dot-path set (best effort)
        setByPath(s.history as unknown as Record<string, unknown>, b.fieldPath, b.value);
      }
      s.reviewLog.push({ at: now, actor: "Dr.", action: `edited ${b.fieldPath}`, detail: String(b.value ?? "").slice(0, 80), patientToken: b.patientToken });
      s.updatedAt = now;
      store.saveSession(s);
      return NextResponse.json({ ok: true as const, session: s });
    }

    if (b.action === "save") {
      s.status = "saved";
      s.updatedAt = now;
      s.reviewLog.push({ at: now, actor: "Dr.", action: "saved", detail: "Verified history saved", patientToken: b.patientToken });
      store.saveSession(s);
      return NextResponse.json({ ok: true as const, session: s });
    }

    if (b.action === "remove" || b.action === "restore") {
      s.reviewLog.push({ at: now, actor: "Dr.", action: b.action, detail: b.fieldPath, patientToken: b.patientToken });
      s.updatedAt = now;
      store.saveSession(s);
      return NextResponse.json({ ok: true as const, session: s });
    }

    return NextResponse.json({ ok: false, error: "Invalid patch" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ ok: false, error: (e as Error).message }, { status: 500 });
  }
}

function setByPath(obj: Record<string, unknown>, path: string, value: unknown) {
  // naive: supports a.b[0].c
  const parts = path.replace(/\]/g, "").replace(/\[/g, ".").split(".");
  let cur: unknown = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const k = parts[i];
    if (cur === null || typeof cur !== "object") return;
    cur = (cur as Record<string, unknown>)[k];
  }
  const last = parts[parts.length - 1];
  if (cur && typeof cur === "object") (cur as Record<string, unknown>)[last] = value;
}
