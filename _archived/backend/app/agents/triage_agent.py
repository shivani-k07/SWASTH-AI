from __future__ import annotations

import uuid
from datetime import datetime, timezone

from app.core.llm import get_llm, parse_json_block
from app.core.safety import apply_safety_rules, URGENCY_EMERGENCY, URGENCY_URGENT
from app.core.state import TriageState


TRIAGE_PROMPT = """You are the Triage Agent in a rural-India health triage system.
Classify the patient's urgency from their spoken description.

Return ONLY JSON:
{{
  "urgency": "emergency" | "urgent" | "routine",
  "urgency_reason": "<short reason>",
  "symptoms": ["<symptom1>", "<symptom2>"],
  "red_flags": ["<any danger signs detected>"],
  "follow_up_questions": ["<question1>", "<question2>"]
}}

Emergency indicators: chest pain, breathlessness, unconsciousness, stroke signs,
severe bleeding, seizures, pregnancy danger signs, infant emergencies.
Urgent: high fever with rash, persistent vomiting/diarrhea, abdominal pain.
Routine: mild cough, minor aches, mild cold.

Patient text (Hindi/English mixed):
\"\"\"{transcript}\"\"\"
"""


async def triage_agent(state: TriageState) -> TriageState:
    state.case_id = state.case_id or str(uuid.uuid4())
    transcript = state.translated_transcript or state.transcript
    state.add_log("Triage: classifying urgency")

    try:
        llm = get_llm()
        resp = await llm.ainvoke(TRIAGE_PROMPT.format(transcript=transcript))
        parsed = parse_json_block(resp.content)
        state.urgency = parsed.get("urgency", "")
        state.urgency_reason = parsed.get("urgency_reason", "")
        state.symptoms = parsed.get("symptoms", state.symptoms)
        state.red_flags = parsed.get("red_flags", [])
        state.follow_up_questions = parsed.get("follow_up_questions", [])
    except Exception as exc:
        state.add_log(f"Triage LLM error: {exc}")
        state.urgency = URGENCY_URGENT  # fail safe toward caution

    # Hard safety rules override any LLM output.
    overrides = apply_safety_rules(state, transcript)
    if overrides["forced_urgency"]:
        state.urgency = overrides["forced_urgency"]
        state.urgency_reason = (
            state.urgency_reason + " [forced by safety rules]"
        ).strip(" []")
        state.red_flags = list(set(state.red_flags + overrides["red_flags"]))
    if overrides["forced_ask_pregnancy"] and not any(
        "pregnan" in q.lower() or "गर्भ" in q for q in state.follow_up_questions
    ):
        state.follow_up_questions.append(
            "Patient ki pregnancy status kya hai? (Kya aap garbhavat hain?)"
        )
    return state
