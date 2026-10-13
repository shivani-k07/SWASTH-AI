export type GroqResult = { text: string; provider: "groq"; segments?: { start: number; end: number; text: string }[] };

export async function groqTranscribe(wav: Blob): Promise<GroqResult> {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error("GROQ_API_KEY not configured");
  const form = new FormData();
  form.append("file", new File([wav], "audio.wav", { type: "audio/wav" }));
  form.append("model", "whisper-large-v3");
  form.append("response_format", "verbose_json");
  form.append("language", "hi");

  const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Groq ${res.status}: ${body.slice(0, 400)}`);
  }
  const json = (await res.json()) as {
    text?: string;
    segments?: { start: number; end: number; text: string; no_speech_prob?: number }[];
  };
  const text = (json.text ?? "").trim();
  // Whisper hallucinates words on silence; high no_speech_prob means no real speech.
  const probs = (json.segments ?? []).map((s) => s.no_speech_prob ?? 0);
  const avgNoSpeech = probs.length ? probs.reduce((a, b) => a + b, 0) / probs.length : 0;
  if (!text || avgNoSpeech > 0.6) throw new Error("Groq returned empty transcript");
  return { text, provider: "groq", segments: json.segments };
}
