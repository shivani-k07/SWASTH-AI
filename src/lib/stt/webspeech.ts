// Placeholder: Web Speech API runs in the browser; there is no server side for it.
// This module exists to document the fallback; the chain.ts handles browser case
// separately. Server simply returns null so the client can use Web Speech if needed.

export function isWebSpeechAvailable(): boolean {
  // Client-side only
  if (typeof window === "undefined") return false;
  return "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
}
