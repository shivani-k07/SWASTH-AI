from __future__ import annotations

import re

from app.core.state import URGENCY_EMERGENCY, URGENCY_URGENT

EMERGENCY_KEYWORDS_HI = [
    "सीने में दर्द", "छाती में दर्द", "सीने का दर्द",
    "chest pain", "chestpain", "seene mein dard", "seedhe mein dard",
    "सांस", "सांस लेने में", "breath", "breathing", "dum", "saans",
    "दमा", "घुटन", "ghutni",
    "बेहोश", "बेहोशी", "unconscious", "faint", "सुस्त", "बहुत सुस्त", "sust",
    "चक्कर", "सिर घूमना", "dizzy", "chakkar", "stroke", "पक्षाघात", "लकवा", "lakva",
    "खून", "रक्त", "bleeding", "blood", "उल्टी में खून", "blood vomit", "khun",
    "गला घोंट", "choke", "दौरा", "seizure", "convulsion", "daura",
    "गर्भवती", "पेट दर्द", "abdominal pain", "pregnancy pain", "pet dard",
    "बच्चा", "शिशु", "infant", "newborn", "नवजात", "baccha", "shishu",
    "सुजन", "swelling", "suicide", "आत्महत्या", "atmahatya",
]

URGENT_KEYWORDS_HI = [
    "बुखार", "fever", "तेज बुखार", "high fever", "दाने", "rash", "चेचक",
    "पेट दर्द", "stomach pain", "abdominal", "जी मिचलाना", "nausea",
    "उल्टी", "vomit", "दस्त", "diarrhea", "loose motion", "खांसी", "cough",
    "पानी", "dehydrat", "निर्जलीकरण", "खून की कमी", "anemia",
]

PREGNANCY_SCREEN_HINTS = ["पेट दर्द", "abdominal pain", "गर्भ", "period", "मासिक"]


def _contains(text: str, keywords: list[str]) -> list[str]:
    found = []
    low = text.lower()
    for kw in keywords:
        if kw.lower() in low or re.search(re.escape(kw.lower()), low):
            found.append(kw)
    return found


def apply_safety_rules(state, transcript: str) -> dict:
    """Hard-coded safety rules that OVERRIDE LLM triage output.

    Returns a dict describing forced overrides.
    """
    overrides: dict = {
        "forced_urgency": None,
        "red_flags": [],
        "forced_ask_pregnancy": False,
        "notes": [],
    }
    text = f"{transcript} {state.translated_transcript}".strip()
    if not text:
        return overrides

    emerg = _contains(text, EMERGENCY_KEYWORDS_HI)
    if emerg:
        overrides["forced_urgency"] = URGENCY_EMERGENCY
        overrides["red_flags"].extend(emerg)
        overrides["notes"].append(
            "Emergency keywords detected; forcing emergency pathway per safety rules."
        )

    # Pregnancy screening for women of reproductive age with abdominal pain
    if _contains(text, PREGNANCY_SCREEN_HINTS):
        overrides["forced_ask_pregnancy"] = True
        overrides["notes"].append(
            "Abdominal/pregnancy hints detected; Diagnosis must ask about pregnancy."
        )

    # Infant fever is always at least urgent
    if _contains(text, ["बच्चा", "शिशु", "infant", "newborn", "नवजात", "बच्चे"]):
        if "बुखार" in text.lower() or "fever" in text.lower():
            if overrides["forced_urgency"] != URGENCY_EMERGENCY:
                overrides["forced_urgency"] = URGENCY_URGENT
            overrides["notes"].append(
                "Infant fever detected; escalating to at least urgent."
            )

    return overrides
