import { sarvamTranscribe } from "@/lib/stt/sarvam";
import { groqTranscribe } from "@/lib/stt/groq";
import { DEMO_PATIENTS } from "@/lib/demo/patients";

export type TranscribeOk = {
  text: string;
  provider: "sarvam" | "groq" | "demo";
  segments?: { start: number; end: number; text: string }[];
  latencyMs: number;
};

export async function transcribe(wav: Blob, opts?: { mode?: "live" | "demo" }): Promise<TranscribeOk> {
  const mode = opts?.mode ?? "live";
  const demoOn = process.env.NEXT_PUBLIC_DEMO_MODE === "on";

  // Demo instant path (airplane mode): no network, deterministic sample
  if (demoOn && mode === "demo") {
    // Use P1 anchor as demo transcript (or caller may override — route handles)
    const text = DEMO_PATIENTS[0].transcript;
    return { text, provider: "demo", latencyMs: 0 };
  }

  const start = Date.now();

  // Try Sarvam first
  try {
    const r = await sarvamTranscribe(wav);
    const latencyMs = Date.now() - start;
    // eslint-disable-next-line no-console
    console.log(`[stt] provider=sarvam latency=${latencyMs}ms`);
    return { text: r.text, provider: "sarvam", latencyMs };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.log(`[stt] sarvam failed: ${(e as Error).message}`);
  }

  // Fallback Groq
  try {
    const r = await groqTranscribe(wav);
    const latencyMs = Date.now() - start;
    // eslint-disable-next-line no-console
    console.log(`[stt] provider=groq latency=${latencyMs}ms`);
    return { text: r.text, provider: "groq", segments: r.segments, latencyMs };
  } catch (e) {
    // eslint-disable-next-line no-console
    console.log(`[stt] groq failed: ${(e as Error).message}`);
  }

  throw new Error("All speech engines unreachable — switch to Demo Mode.");
}
