from __future__ import annotations

from app.core.config import settings
from app.core.state import (
    TriageState,
    URGENCY_EMERGENCY,
    URGENCY_ROUTINE,
    URGENCY_URGENT,
)

DISCLAIMER = (
    "SwasthAI ek triage sahayak hai, antim nidan nahi. "
    "Lakshan badhein to turant doctor se milen. Aapaatkal mein 108 dial karein."
)


async def action_agent(state: TriageState) -> TriageState:
    state.add_log("Action: deciding next step")
    urgency = state.urgency or URGENCY_ROUTINE

    if urgency == URGENCY_EMERGENCY:
        state.recommended_action = "emergency_referral"
        state.response_text = (
            f"Aapki sthiti gambhir ho sakti hai. Turant {settings.emergency_phone} "
            "par call karein aur apne najdiki PHC ya asptal jayein. "
            "Hum aapka location share kar rahe hain."
        )
    elif urgency == URGENCY_URGENT:
        state.recommended_action = "teleconsult_booking"
        state.response_text = (
            "Aapki sthiti urgent hai. Doctor 4 ghante ke andar call karenge. "
            "Tab tak aaram karein aur paani dete rahein. "
            "Agar saans lene mein takleef ho ya bahut susti ho, turant 108 call karein."
        )
        if state.home_remedy:
            state.response_text += " " + state.home_remedy
    else:
        state.recommended_action = "home_remedy"
        remedy = (
            state.home_remedy
            or "Aaram karein, garam paani piyein, aur lakshan nigrani rakhein."
        )
        state.response_text = remedy + " " + DISCLAIMER

    state.disclaimer = DISCLAIMER
    return state
