export type SarvamResult = { text: string; provider: "sarvam" };

export async function sarvamTranscribe(wav: Blob): Promise<SarvamResult> {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY not configured");
  const form = new FormData();
  form.append("file", new File([wav], "audio.wav", { type: "audio/wav" }));
  form.append("model", process.env.SARVAM_STT_MODEL || "saaras:v4");
  form.append("language_code", "unknown");

  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": key },
    body: form,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Sarvam ${res.status}: ${body.slice(0, 400)}`);
  }
  const json = (await res.json()) as { transcript?: string; text?: string };
  const text = (json.transcript ?? json.text ?? "").trim();
  if (!text) throw new Error("Sarvam returned empty transcript");
  return { text, provider: "sarvam" };
}
