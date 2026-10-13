from __future__ import annotations

from datetime import datetime, timezone

from app.core.state import TriageState
from app.core.config import settings


async def summary_agent(state: TriageState) -> TriageState:
    state.add_log("Summary: building structured case JSON")
    summary = {
        "case_id": state.case_id,
        "patient_phone": state.patient_phone,
        "language": state.language,
        "transcript": state.transcript,
        "translated_transcript": state.translated_transcript,
        "symptoms": state.symptoms,
        "patient_profile": state.patient_profile,
        "urgency": state.urgency,
        "urgency_reason": state.urgency_reason,
        "red_flags": state.red_flags,
        "follow_up_questions": state.follow_up_questions,
        "follow_up_answers": state.follow_up_answers,
        "differentials": state.differentials,
        "recommended_action": state.recommended_action,
        "home_remedy": state.home_remedy,
        "disclaimer": state.disclaimer,
        "icmr_citations": [
            {
                "id": c.get("id"),
                "title": c.get("title"),
                "section": c.get("section"),
                "source": c.get("source"),
                "page": c.get("page"),
                "url": c.get("url"),
            }
            for c in state.citations
        ],
        "response_text": state.response_text,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "emergency_phone": settings.emergency_phone,
    }
    state.summary_json = summary
    return state
