from __future__ import annotations

from typing import Any

from langgraph.graph import END, StateGraph

from app.agents.action_agent import action_agent
from app.agents.diagnosis_agent import diagnosis_agent
from app.agents.rag_agent_node import rag_agent_node
from app.agents.summary_agent import summary_agent
from app.agents.triage_agent import triage_agent
from app.core.state import TriageState


def build_graph():
    """Build the 5-agent + orchestrator LangGraph pipeline."""
    builder = StateGraph(TriageState)

    builder.add_node("triage", triage_agent)
    builder.add_node("rag", rag_agent_node)
    builder.add_node("diagnosis", diagnosis_agent)
    builder.add_node("action", action_agent)
    builder.add_node("summary", summary_agent)

    builder.set_entry_point("triage")

    def route_after_triage(state: TriageState) -> str:
        # Emergencies skip heavy RAG/diagnosis to escalate fast.
        if state.urgency == "emergency":
            return "action"
        return "rag"

    builder.add_conditional_edges(
        "triage", route_after_triage, {"action": "action", "rag": "rag"}
    )
    builder.add_edge("rag", "diagnosis")
    builder.add_edge("diagnosis", "action")
    builder.add_edge("action", "summary")
    builder.add_edge("summary", END)

    return builder.compile()


graph = build_graph()
