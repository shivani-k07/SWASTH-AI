from __future__ import annotations

import os
import uuid

from fastapi import FastAPI, Request, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from app.core.config import settings
from app.core.orchestrator import graph
from app.core.state import TriageState
from app.core.store import case_store
from app.core.voice import voice_pipeline

app = FastAPI(title="SwasthAI API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _get(result, key, default=None):
    """LangGraph ainvoke returns a dict (or state); read a field from either."""
    if isinstance(result, dict):
        return result.get(key, default)
    return getattr(result, key, default)


@app.get("/health")
async def health():
    return {
        "status": "ok",
        "llm": settings.has_llm,
        "voice": settings.has_voice,
        "vector": settings.has_vector,
        "db": settings.has_db,
    }


@app.post("/triage/process")
async def triage_process(
    request: Request,
    transcript: str = Form(""),
    patient_phone: str = Form(""),
    language: str = Form("hi-IN"),
    audio: UploadFile = File(None),
    case_id: str = Form(""),
):
    """Run the full LangGraph agent pipeline on a transcript or audio file."""
    audio_bytes = await audio.read() if audio else b""
    if not transcript and audio_bytes:
        transcript = await voice_pipeline.speech_to_text(
            audio_bytes, audio.content_type or "audio/ogg"
        )
    if not transcript:
        raise HTTPException(400, "Provide 'transcript' or an audio file.")

    state = TriageState(
        case_id=case_id or str(uuid.uuid4()),
        patient_phone=patient_phone,
        language=language,
        transcript=transcript,
    )
    result: TriageState = await graph.ainvoke(state)
    summary = _get(result, "summary_json", {})
    await case_store.create_case(summary)
    return JSONResponse(summary)


@app.post("/triage/text")
async def triage_text(payload: dict):
    """JSON variant of triage/process for the dashboard demo."""
    state = TriageState(
        case_id=payload.get("case_id") or str(uuid.uuid4()),
        patient_phone=payload.get("patient_phone", ""),
        language=payload.get("language", "hi-IN"),
        transcript=payload.get("transcript", ""),
    )
    result: TriageState = await graph.ainvoke(state)
    summary = _get(result, "summary_json", {})
    await case_store.create_case(summary)
    return summary


@app.get("/cases")
async def list_cases(status: str = None):
    return await case_store.list_cases(status)


@app.get("/cases/{case_id}")
async def get_case(case_id: str):
    case = await case_store.get_case(case_id)
    if not case:
        raise HTTPException(404, "Case not found")
    return case


@app.post("/cases/{case_id}/assign")
async def assign_case(case_id: str, payload: dict):
    await case_store.update_case(case_id, {"assigned_doctor_id": payload.get("doctor_id"), "status": "booked"})
    return {"ok": True}


@app.post("/cases/{case_id}/complete")
async def complete_case(case_id: str):
    await case_store.update_case(case_id, {"status": "completed"})
    return {"ok": True}


@app.post("/webhooks/twilio/whatsapp")
async def twilio_whatsapp(request: Request):
    """Twilio WhatsApp webhook. Handles voice notes + text, replies in Hindi."""
    form = await request.form()
    from_number = form.get("From", "")
    body = form.get("Body", "")
    media_url = form.get("MediaUrl0", "")
    num_media = int(form.get("NumMedia", "0") or "0")

    transcript = body
    if num_media > 0 and media_url:
        transcript = await _fetch_and_transcribe(media_url)
        if not transcript:
            transcript = body

    state = TriageState(
        case_id=str(uuid.uuid4()),
        patient_phone=from_number,
        language="hi-IN",
        transcript=transcript,
    )
    result: TriageState = await graph.ainvoke(state)
    summary = _get(result, "summary_json", {})
    await case_store.create_case(summary)

    audio = await voice_pipeline.text_to_speech(_get(result, "response_text", ""), "hi-IN")
    voice_url = await _upload_voice(audio) if audio else None

    twiml = _build_twiml(_get(result, "response_text", ""), voice_url)
    return Response(content=twiml, media_type="application/xml")


@app.post("/webhooks/twilio/voice")
async def twilio_voice(request: Request):
    """Twilio Voice webhook: record caller, transcribe, respond."""
    form = await request.form()
    from_number = form.get("From", "")
    recording_url = form.get("RecordingUrl", "")

    transcript = ""
    if recording_url:
        transcript = await _fetch_and_transcribe(recording_url + ".ogg")

    if not transcript:
        twiml = (
            "<Response><Say language='hi-IN'>Namaste. Kripya apne lakshan "
            "batayein. Dhanyavaad.</Say></Response>"
        )
        return Response(content=twiml, media_type="application/xml")

    state = TriageState(
        case_id=str(uuid.uuid4()),
        patient_phone=from_number,
        language="hi-IN",
        transcript=transcript,
    )
    result: TriageState = await graph.ainvoke(state)
    summary = _get(result, "summary_json", {})
    await case_store.create_case(summary)
    twiml = _build_twiml(_get(result, "response_text", ""))
    return Response(content=twiml, media_type="application/xml")


async def _fetch_and_transcribe(url: str) -> str:
    import httpx

    try:
        async with httpx.AsyncClient(timeout=30, follow_redirects=True) as client:
            headers = {}
            if settings.twilio_account_sid:
                headers["Authorization"] = (
                    "Basic "
                    + __import__("base64")
                    .b64encode(
                        f"{settings.twilio_account_sid}:{settings.twilio_auth_token}".encode()
                    )
                    .decode()
                )
            resp = await client.get(url, headers=headers)
            if resp.status_code == 200:
                return await voice_pipeline.speech_to_text(resp.content)
    except Exception as exc:
        print(f"[twilio] transcribe failed: {exc}")
    return ""


async def _upload_voice(audio: bytes) -> str | None:
    # In a real deployment upload to Supabase Storage / S3. Stub returns None.
    return None


def _build_twiml(text: str, voice_url: str | None = None) -> str:
    if voice_url:
        return (
            "<Response>"
            f"<Play>{voice_url}</Play>"
            f"<Body>{text}</Body>"
            "</Response>"
        )
    escaped = (text or "").replace("&", "aur").replace("<", "").replace(">", "")
    return (
        "<Response>"
        f"<Say language='hi-IN'>{escaped}</Say>"
        "</Response>"
    )
