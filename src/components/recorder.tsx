"use client";

import { useEffect, useRef, useState } from "react";
import { audioBufferToWav } from "@/lib/audio/wav";

type Props = {
  onWavReady?: (wav: Blob, durationSec: number) => void;
  onError?: (msg: string) => void;
  busy?: boolean;
};

const MAX_SECONDS = 28;

export function Recorder({ onWavReady, onError, busy }: Props) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [wavBlob, setWavBlob] = useState<Blob | null>(null);
  const [wavUrl, setWavUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [permError, setPermError] = useState<string | null>(null);
  const [unsupported, setUnsupported] = useState(false);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animRef = useRef<number | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      ctxRef.current?.close().catch(() => {});
      if (wavUrl) URL.revokeObjectURL(wavUrl);
    };
  }, [wavUrl]);

  async function start() {
    setPermError(null);
    setUnsupported(false);
    setWavBlob(null);
    if (wavUrl) {
      URL.revokeObjectURL(wavUrl);
      setWavUrl(null);
    }
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setUnsupported(true);
      onError?.("Recording is not supported in this browser. Use a modern Chrome or Edge, or switch to Demo Mode.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      ctxRef.current = audioCtx;
      const src = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      analyserRef.current = analyser;

      const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
      let chosen: string | undefined;
      for (const m of mimeCandidates) {
        try {
          if (MediaRecorder.isTypeSupported(m)) {
            chosen = m;
            break;
          }
        } catch {}
      }
      const rec = new MediaRecorder(stream, chosen ? { mimeType: chosen } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        const webm = new Blob(chunksRef.current, { type: chosen ?? "audio/webm" });
        try {
          const ab = await webm.arrayBuffer();
          const decodeCtx = new AudioContext();
          const decoded = await decodeCtx.decodeAudioData(ab.slice(0));
          await decodeCtx.close().catch(() => {});
          const wav = audioBufferToWav(decoded);
          setWavBlob(wav);
          setWavUrl(URL.createObjectURL(wav));
          setDuration(decoded.duration);
          onWavReady?.(wav, decoded.duration);
        } catch (e) {
          onError?.((e as Error).message || "Could not convert the recording. Try again, or use Demo Mode.");
        }
        stream.getTracks().forEach((t) => t.stop());
        if (animRef.current) cancelAnimationFrame(animRef.current);
      };
      recRef.current = rec;
      rec.start(100);
      setRecording(true);
      setElapsed(0);
      elapsedRef.current = 0;
      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
        if (elapsedRef.current >= MAX_SECONDS) stop();
      }, 1000) as unknown as number;

      const canvas = canvasRef.current;
      if (canvas) drawBars(canvas, analyser);
    } catch (e) {
      const msg = (e as Error).message || "";
      if (/NotAllowedError|Permission denied/i.test(msg)) {
        setPermError("Microphone permission was denied. Allow it in your browser settings and reload — or use Demo Mode.");
      } else {
        setPermError(msg || "Could not start the microphone. Check permissions, or use Demo Mode.");
      }
      onError?.(msg);
    }
  }

  function drawBars(canvas: HTMLCanvasElement, analyser: AnalyserNode) {
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;
    const ctx: CanvasRenderingContext2D = ctx2d;
    const data = new Uint8Array(analyser.frequencyBinCount);
    const bars = 32;
    function tick() {
      if (document.hidden) {
        animRef.current = requestAnimationFrame(() => tick());
        return;
      }
      analyser.getByteFrequencyData(data);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const barW = w / bars;
      for (let i = 0; i < bars; i++) {
        const idx = Math.floor((i / bars) * data.length);
        const v = data[idx] / 255;
        const bh = Math.max(2, v * h);
        ctx.fillStyle = "#0f766e";
        ctx.fillRect(i * barW + 1, h - bh, barW - 2, bh);
      }
      animRef.current = requestAnimationFrame(() => tick());
    }
    tick();
  }

  function stop() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (animRef.current) {
      cancelAnimationFrame(animRef.current);
      animRef.current = null;
    }
    setRecording(false);
    if (recRef.current && recRef.current.state !== "inactive") recRef.current.stop();
  }
  stopRef.current = stop;

  function discard() {
    if (wavUrl) URL.revokeObjectURL(wavUrl);
    setWavUrl(null);
    setWavBlob(null);
    setDuration(0);
    setElapsed(0);
  }

  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");
  const shown = recording ? `${mm}:${ss}` : wavBlob ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, "0")}` : "00:00";

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-col items-center gap-3">
        <div className="relative flex h-28 w-28 items-center justify-center">
          {recording && <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-red-300/50" />}
          {recording && <span aria-hidden className="absolute inset-2 rounded-full border-2 border-red-400/70" />}
          <button
            onClick={recording ? stop : start}
            disabled={busy}
            aria-label={recording ? "Stop recording" : "Start recording"}
            aria-pressed={recording}
            className={`relative flex h-24 w-24 items-center justify-center rounded-full border-2 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
              recording ? "border-red-500 bg-red-500 text-white" : "border-zinc-300 bg-white text-zinc-800 hover:border-teal-700 hover:text-teal-800"
            } focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700`}
          >
            {recording ? "■ Stop" : "● Speak"}
          </button>
        </div>

        <p className="text-base font-semibold text-zinc-800">
          {recording ? "Listening… stop when the patient finishes" : busy ? "Working…" : "Tap to speak"}
        </p>
        <p className="-mt-2 font-mono text-sm tabular-nums text-zinc-600" aria-live="polite">{shown}</p>

        <canvas ref={canvasRef} width={320} height={40} className="h-10 w-full max-w-[320px] rounded-lg border border-zinc-100 bg-zinc-50" aria-hidden />

        {!wavBlob ? (
          <p className="text-center text-sm text-zinc-600">Up to {MAX_SECONDS} seconds per clip. A full sentence is enough.</p>
        ) : (
          <div className="w-full space-y-2">
            <p className="text-sm font-semibold text-zinc-800">Recording ready — {duration.toFixed(1)}s</p>
            {wavUrl && <audio controls src={wavUrl} className="w-full" />}
            <div className="flex gap-2">
              <p className="flex-1 self-center rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-sm text-teal-900">
                {busy ? "Transcribing…" : "Transcription starts automatically"}
              </p>
              <button onClick={discard} className="min-h-[44px] rounded-full border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">
                Discard
              </button>
            </div>
          </div>
        )}

        {permError && <p className="w-full rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900" role="alert">{permError}</p>}
        {unsupported && !permError && (
          <p className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            This browser cannot record audio. Use Chrome or Edge, or switch to Demo Mode.
          </p>
        )}

        <p className="text-sm text-zinc-600">🛡️ Voice is processed in memory only — never stored.</p>
      </div>
    </div>
  );
}
