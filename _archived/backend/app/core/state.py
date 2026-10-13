from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any, Optional

URGENCY_EMERGENCY = "emergency"
URGENCY_URGENT = "urgent"
URGENCY_ROUTINE = "routine"


@dataclass
class TriageState:
    """Shared state passed between LangGraph agents."""

    case_id: str = ""
    patient_phone: str = ""
    language: str = "hi-IN"
    audio_url: Optional[str] = None
    transcript: str = ""
    translated_transcript: str = ""

    symptoms: list[str] = field(default_factory=list)
    patient_profile: dict[str, Any] = field(default_factory=dict)
    follow_up_questions: list[str] = field(default_factory=list)
    follow_up_answers: dict[str, str] = field(default_factory=dict)

    urgency: str = ""
    urgency_reason: str = ""
    red_flags: list[str] = field(default_factory=list)

    retrieved_guidelines: list[dict[str, Any]] = field(default_factory=list)
    citations: list[dict[str, Any]] = field(default_factory=list)

    differentials: list[str] = field(default_factory=list)
    recommended_action: str = ""
    home_remedy: str = ""
    disclaimer: str = ""

    assigned_doctor_id: Optional[str] = None
    summary_json: dict[str, Any] = field(default_factory=dict)
    response_text: str = ""

    error: Optional[str] = None
    log: list[str] = field(default_factory=list)

    def add_log(self, msg: str) -> None:
        self.log.append(msg)
