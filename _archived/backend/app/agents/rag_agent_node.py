from __future__ import annotations

from app.core.rag import rag_agent
from app.core.state import TriageState


async def rag_agent_node(state: TriageState) -> TriageState:
    state.add_log("RAG: retrieving ICMR guidelines")
    query = f"{state.translated_transcript or state.transcript} " + " ".join(
        state.symptoms
    )
    guidelines = await rag_agent.retrieve(query, top_k=4)
    state.retrieved_guidelines = guidelines
    result = await rag_agent.synthesize(
        state.translated_transcript or state.transcript, guidelines
    )
    state.citations = result["citations"]
    if result["guidance"]:
        state.home_remedy = state.home_remedy or result["guidance"]
    return state
