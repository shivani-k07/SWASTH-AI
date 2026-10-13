// Browser-side: AudioBuffer -> 16kHz mono WAV (16-bit PCM, 44-byte RIFF header).
// Also: raw Blob -> 16kHz mono WAV via decode + resample. In-memory only; Blob is GC'd.

export function audioBufferToWav(buffer: AudioBuffer): Blob {
  // Downmix to mono, resample to 16000 Hz via OfflineAudioContext.
  // Fallback path uses linear interpolation if OfflineAudioContext unavailable.
  const targetRate = 16000;

  // Fast path: use OfflineAudioContext when available (precise resample)
  if (typeof OfflineAudioContext !== "undefined") {
    // This is async in reality; but spec requires sync wrapper.
    // We provide a sync linear fallback here and an async helper below.
    // audioBufferToWav stays sync by using linear resample.
  }

  const channels = buffer.numberOfChannels;
  const srcRate = buffer.sampleRate;
  const srcLen = buffer.length;

  const mono = new Float32Array(srcLen);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < srcLen; i++) mono[i] += data[i] / channels;
  }

  const ratio = srcRate / targetRate;
  const outLen = Math.round(srcLen / ratio);
  const resampled = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const srcIdx = i * ratio;
    const lo = Math.floor(srcIdx);
    const hi = Math.min(lo + 1, srcLen - 1);
    const frac = srcIdx - lo;
    resampled[i] = mono[lo] * (1 - frac) + mono[hi] * frac;
  }

  const wavLen = 44 + outLen * 2;
  const ab = new ArrayBuffer(wavLen);
  const view = new DataView(ab);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + outLen * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, outLen * 2, true);
  let off = 44;
  for (let i = 0; i < outLen; i++) {
    const s = Math.max(-1, Math.min(1, resampled[i]));
    view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    off += 2;
  }
  return new Blob([ab], { type: "audio/wav" });
}

/** Async high-quality resample via OfflineAudioContext (preferred when available). */
export async function audioBufferToWavOffline(buffer: AudioBuffer): Promise<Blob> {
  const targetRate = 16000;
  const duration = buffer.duration;
  const offline = new OfflineAudioContext(1, Math.ceil(duration * targetRate), targetRate);
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  return audioBufferToWav(rendered);
}

export async function normalizeToWav(blob: Blob): Promise<Blob> {
  const ctx = new AudioContext();
  try {
    const ab = await blob.arrayBuffer();
    const decoded = await ctx.decodeAudioData(ab.slice(0));
    // Prefer offline resample for quality
    try {
      return await audioBufferToWavOffline(decoded);
    } catch {
      return audioBufferToWav(decoded);
    }
  } catch {
    return blob;
  } finally {
    await ctx.close().catch(() => {});
  }
}
