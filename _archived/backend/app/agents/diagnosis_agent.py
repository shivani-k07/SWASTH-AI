from __future__ import annotations

from app.core.llm import get_llm, parse_json_block
from app.core.state import TriageState


DIAGNOSIS_PROMPT = """You are the Diagnosis Agent. Given the patient transcript, detected
symptoms and urgency, produce a refined differential list and any additional
follow-up questions needed to safely triage.

Return ONLY JSON:
{{
  "differentials": ["<diff1>", "<diff2>", "<diff3>"],
  "follow_up_questions": ["<extra question if needed>"]
}}

Keep differentials as short clinical categories (e.g., "Viral exanthem",
"Measles", "Chickenpox"). Do NOT give a final diagnosis.

Transcript: {transcript}
Symptoms: {symptoms}
Urgency: {urgency}
"""


async def diagnosis_agent(state: TriageState) -> TriageState:
    state.add_log("Diagnosis: refining differential")
    transcript = state.translated_transcript or state.transcript
    try:
        llm = get_llm()
        resp = await llm.ainvoke(
            DIAGNOSIS_PROMPT.format(
                transcript=transcript,
                symptoms=", ".join(state.symptoms) or "unknown",
                urgency=state.urgency or "unknown",
            )
        )
        parsed = parse_json_block(resp.content)
        diffs = parsed.get("differentials", [])
        if diffs:
            state.differentials = diffs
        extra = parsed.get("follow_up_questions", [])
        if extra:
            state.follow_up_questions = list(
                set(state.follow_up_questions + extra)
            )
    except Exception as exc:
        state.add_log(f"Diagnosis LLM error: {exc}")
        state.differentials = state.differentials or ["Unspecified condition"]
    return state
