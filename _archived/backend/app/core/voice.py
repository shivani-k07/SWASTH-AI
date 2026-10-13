from __future__ import annotations

import base64
import httpx

from app.core.config import settings


class VoicePipeline:
    """Handles Indic STT and TTS via Sarvam AI, with OpenAI Whisper fallback."""

    def __init__(self) -> None:
        self.sarvam_key = settings.sarvam_api_key
        self.sarvam_url = settings.sarvam_api_url
        self.openai_key = settings.openai_api_key

    async def speech_to_text(
        self, audio_bytes: bytes, content_type: str = "audio/ogg"
    ) -> str:
        """Transcribe audio. Tries Sarvam, falls back to OpenAI Whisper."""
        if self.sarvam_key:
            try:
                return await self._sarvam_stt(audio_bytes, content_type)
            except Exception as exc:  # pragma: no cover
                print(f"[voice] Sarvam STT failed: {exc}; falling back to Whisper")
        if self.openai_key:
            return await self._whisper_stt(audio_bytes)
        return ""

    async def _sarvam_stt(self, audio_bytes: bytes, content_type: str) -> str:
        b64 = base64.b64encode(audio_bytes).decode()
        # Sarvam accepts a data URI style payload for some endpoints.
        payload = {
            "audio": b64,
            "language_code": "auto",
            "model": "saarika:v1",
        }
        headers = {"api-subscription-key": self.sarvam_key}
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{self.sarvam_url}/speech-to-text",
                json=payload,
                headers=headers,
            )
            resp.raise_for_status()
            data = resp.json()
            return data.get("transcript") or data.get("text") or ""

    async def _whisper_stt(self, audio_bytes: bytes) -> str:
        from io import BytesIO

        files = {"file": ("audio.ogg", BytesIO(audio_bytes), "audio/ogg")}
        data = {"model": "whisper-1"}
        headers = {"Authorization": f"Bearer {self.openai_key}"}
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers=headers,
                data=data,
                files=files,
            )
            resp.raise_for_status()
            return resp.json().get("text", "")

    async def text_to_speech(self, text: str, language_code: str = "hi-IN") -> bytes:
        """Synthesize Hindi/Indic speech. Tries Sarvam, falls back to OpenAI TTS."""
        if self.sarvam_key:
            try:
                return await self._sarvam_tts(text, language_code)
            except Exception as exc:  # pragma: no cover
                print(f"[voice] Sarvam TTS failed: {exc}; falling back to OpenAI")
        if self.openai_key:
            return await self._openai_tts(text)
        return b""

    async def _sarvam_tts(self, text: str, language_code: str) -> bytes:
        payload = {
            "text": text,
            "target_language_code": language_code,
            "speaker": "meera",
            "model": "bulbul:v1",
        }
        headers = {"api-subscription-key": self.sarvam_key}
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{self.sarvam_url}/text-to-speech",
                json=payload,
                headers=headers,
            )
            resp.raise_for_status()
            data = resp.json()
            b64 = data.get("audio") or data.get("audio_content") or ""
            return base64.b64decode(b64) if b64 else b""

    async def _openai_tts(self, text: str) -> bytes:
        payload = {"model": "tts-1", "input": text, "voice": "nova"}
        headers = {
            "Authorization": f"Bearer {self.openai_key}",
            "Content-Type": "application/json",
        }
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://api.openai.com/v1/audio/speech",
                json=payload,
                headers=headers,
            )
            resp.raise_for_status()
            return resp.content


voice_pipeline = VoicePipeline()
