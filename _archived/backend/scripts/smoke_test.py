"""Offline smoke test: runs the LangGraph pipeline with stubbed LLM/voice/vector.

Run:  python scripts/smoke_test.py
"""
from __future__ import annotations

import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

# Stub external services BEFORE importing app modules.
import app.core.llm as llm_mod  # noqa: E402
import app.core.rag as rag_mod  # noqa: E402
import app.core.voice as voice_mod  # noqa: E402

TRIAGE = """{"urgency":"urgent","urgency_reason":"fever with rash in child",
"symptoms":["fever","rash"],"red_flags":[],
"follow_up_questions":["child age?","duration?"]}"""
DIAG = """{"differentials":["Viral exanthem","Measles","Chickenpox"],
"follow_up_questions":["age?"]}"""


class _StubLLM:
    def __init__(self, payload):
        self._payload = payload

    async def ainvoke(self, prompt):
        class R:
            content = self._payload

        return R()


llm_mod.get_llm = lambda: _StubLLM(TRIAGE)
llm_mod.get_json_llm = llm_mod.get_llm


async def _stub_synthesize(self, transcript, guidelines):
    return {
        "citations": guidelines[:1],
        "guidance": "ORS aur paani dena jari rakhein.",
    }


async def _stub_retrieve(self, q, top_k=4):
    return [
    {
        "id": "icmr-0",
        "title": "Management of Fever with Rash in Children",
        "section": "Pediatric Fever",
        "source": "ICMR STG",
        "page": 12,
        "url": "https://example.com",
        "text": "Fever with rash requires assessment for measles, chickenpox.",
    }
]


rag_mod.RAGAgent.retrieve = _stub_retrieve
rag_mod.RAGAgent.synthesize = _stub_synthesize
voice_mod.voice_pipeline = None  # not needed


from app.core.orchestrator import graph  # noqa: E402
from app.core.state import TriageState  # noqa: E402


async def main():
    for text in [
        "Mere bacche ko bukhar hai aur pet pe daane hain.",
        "Mujhe seene mein dard aur saans lene mein takleef hai.",
    ]:
        state = TriageState(transcript=text, patient_phone="demo")
        result = await graph.ainvoke(state)
        s = result["summary_json"] if isinstance(result, dict) else result.summary_json
        print("=" * 60)
        print("INPUT :", text)
        print("URGENCY:", s["urgency"])
        print("ACTION :", s["recommended_action"])
        print("DIFFS  :", s["differentials"])
        print("CITES  :", [c["title"] for c in s["icmr_citations"]])
        print("RESP   :", s["response_text"][:80], "...")
    print("\nSMOKE TEST PASSED")


if __name__ == "__main__":
    asyncio.run(main())
