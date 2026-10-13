import { NextRequest, NextResponse } from "next/server";
import { transcribe } from "@/lib/stt/chain";

export const runtime = "nodejs";

const MAX_BYTES = 10 * 1024 * 1024;

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get("audio");
    const mode = (form.get("mode") as string) === "demo" ? "demo" : "live";

    if (!(file instanceof Blob)) {
      return NextResponse.json({ ok: false, error: "No audio file provided (field 'audio')." }, { status: 400 });
    }
    if (file.size === 0) return NextResponse.json({ ok: false, error: "Empty audio file." }, { status: 400 });
    if (file.size > MAX_BYTES) return NextResponse.json({ ok: false, error: "Audio too large (max 10MB)." }, { status: 413 });
    const type = (file as File).type || "";
    if (type && !type.startsWith("audio/")) return NextResponse.json({ ok: false, error: "Invalid audio type." }, { status: 400 });

    // Blob is in-memory only (R4) — no fs/db write; GC'd after response.
    const result = await transcribe(file as Blob, { mode });
    return NextResponse.json({ ok: true as const, transcript: result.text, provider: result.provider, segments: result.segments ?? null, latencyMs: result.latencyMs });
  } catch (e) {
    // Friendly fallback error per spec
    const msg = (e as Error).message || "Transcription failed";
    const isAllFailed = msg.includes("All speech engines");
    return NextResponse.json({ ok: false as const, error: msg }, { status: isAllFailed ? 503 : 500 });
  }
}
