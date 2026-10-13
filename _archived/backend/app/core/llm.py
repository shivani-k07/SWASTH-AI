from __future__ import annotations

import json
from app.core.config import settings


def get_llm():
    """Return a LangChain chat model based on configured primary/fallback."""
    if settings.primary_llm == "groq" and settings.groq_api_key:
        from langchain_openai import ChatOpenAI

        return ChatOpenAI(
            model=settings.llm_model,
            temperature=0.2,
            max_tokens=1024,
            api_key=settings.groq_api_key,
            base_url="https://api.groq.com/openai/v1",
        )
    if settings.primary_llm == "claude" and settings.anthropic_api_key:
        from langchain_anthropic import ChatAnthropic

        return ChatAnthropic(
            model=settings.llm_model,
            temperature=0.2,
            max_tokens=1024,
            api_key=settings.anthropic_api_key,
        )
    if settings.openai_api_key:
        from langchain_openai import ChatOpenAI

        model = (
            settings.llm_model
            if settings.primary_llm == "gpt"
            else settings.fallback_llm_model
        )
        return ChatOpenAI(
            model=model,
            temperature=0.2,
            max_tokens=1024,
            api_key=settings.openai_api_key,
        )
    raise RuntimeError("No LLM credentials configured (GROQ, ANTHROPIC, or OPENAI).")


def get_json_llm():
    """LLM configured to emit JSON when possible."""
    llm = get_llm()
    try:
        return llm.bind(response_format={"type": "json_object"})
    except Exception:
        return llm


def parse_json_block(text: str):
    """Parse JSON from an LLM response, tolerating code fences."""
    if text is None:
        return {}
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[-1] if "\n" in cleaned else cleaned
        if cleaned.endswith("```"):
            cleaned = cleaned[: -3]
        cleaned = cleaned.strip()
        if cleaned.startswith("json"):
            cleaned = cleaned[4:].strip()
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start != -1 and end != -1:
            try:
                return json.loads(cleaned[start : end + 1])
            except json.JSONDecodeError:
                return {}
        return {}
