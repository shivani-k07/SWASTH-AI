from __future__ import annotations

import json
import os
from typing import Any

from app.core.config import settings
from app.core.llm import parse_json_block, get_llm

EMBED_MODEL = "BAAI/bge-small-en-v1.5"
EMBED_DIM = 384
ICMR_JSON = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(__file__))),
    "data",
    "icmr",
    "icmr_sample.json",
)


def _get_embedder():
    """Lazy-load fastembed TextEmbedding (downloads ~50MB model on first run)."""
    try:
        from fastembed import TextEmbedding

        return TextEmbedding(model_name=EMBED_MODEL)
    except Exception as exc:
        print(f"[rag] fastembed unavailable: {exc}")
        return None


def _load_local_icmr() -> list[dict[str, Any]]:
    if not os.path.exists(ICMR_JSON):
        return []
    with open(ICMR_JSON, "r", encoding="utf-8") as f:
        return json.load(f).get("guidelines", [])


class RAGAgent:
    """Retrieves ICMR Standard Treatment Guideline snippets via Pinecone."""

    def __init__(self) -> None:
        self.index = None
        self._embedder = None
        if settings.has_vector:
            try:
                import pinecone

                pc = pinecone.Pinecone(api_key=settings.pinecone_api_key)
                existing = [i.name for i in pc.list_indexes()]
                if settings.pinecone_index not in existing:
                    from pinecone import ServerlessSpec

                    pc.create_index(
                        name=settings.pinecone_index,
                        dimension=EMBED_DIM,
                        metric="cosine",
                        spec=ServerlessSpec(cloud="aws", region="us-east-1"),
                    )
                    print(f"[rag] created Pinecone index '{settings.pinecone_index}'")
                self.index = pc.Index(settings.pinecone_index)
            except Exception as exc:
                print(f"[rag] Pinecone init failed: {exc}")

    def _embed(self, text: str) -> list[float]:
        if self._embedder is None:
            self._embedder = _get_embedder()
        if self._embedder is None:
            return []
        return list(self._embedder.embed([text]))[0].tolist()

    async def retrieve(self, query: str, top_k: int = 4) -> list[dict[str, Any]]:
        # Try Pinecone vector search
        if self.index is not None:
            try:
                vector = self._embed(query)
                if vector:
                    res = self.index.query(
                        vector=vector, top_k=top_k, include_metadata=True
                    )
                    out = []
                    for match in res.get("matches", []):
                        meta = match.get("metadata", {})
                        out.append(
                            {
                                "id": match.get("id"),
                                "score": match.get("score"),
                                "title": meta.get("title", ""),
                                "section": meta.get("section", ""),
                                "source": meta.get("source", "ICMR STG"),
                                "page": meta.get("page"),
                                "url": meta.get("url", ""),
                                "text": meta.get("text", ""),
                            }
                        )
                    if out:
                        return out
            except Exception as exc:
                print(f"[rag] Pinecone query failed: {exc}")

        # Fallback: keyword match against local ICMR JSON
        return self._keyword_fallback(query, top_k)

    def _keyword_fallback(self, query: str, top_k: int) -> list[dict[str, Any]]:
        guidelines = _load_local_icmr()
        if not guidelines:
            return []
        query_lower = query.lower()
        scored = []
        for i, g in enumerate(guidelines):
            text = (g.get("title", "") + " " + g.get("text", "")).lower()
            score = sum(1 for kw in query_lower.split() if kw in text)
            if score > 0:
                scored.append((score, i, g))
        scored.sort(key=lambda x: x[0], reverse=True)
        results = []
        for _, i, g in scored[:top_k]:
            results.append(
                {
                    "id": f"icmr-{i}",
                    "score": 1.0,
                    "title": g.get("title", ""),
                    "section": g.get("section", ""),
                    "source": g.get("source", "ICMR STG"),
                    "page": g.get("page"),
                    "url": g.get("url", ""),
                    "text": g.get("text", ""),
                }
            )
        return results

    async def synthesize(self, transcript: str, guidelines: list[dict]) -> dict:
        """Use LLM to pick relevant citations + draft safe guidance."""
        if not guidelines:
            return {"citations": [], "guidance": ""}
        guideline_block = "\n\n".join(
            f"[{g['id']}] {g['title']} / {g['section']}\n{g['text']}"
            for g in guidelines
        )
        prompt = (
            "You are a clinical safety assistant. Given a patient transcript and "
            "retrieved ICMR guideline snippets, select the most relevant citations "
            "and draft 1-2 sentences of safe, non-diagnostic guidance.\n\n"
            f"PATIENT: {transcript}\n\n"
            f"GUIDELINES:\n{guideline_block}\n\n"
            'Respond ONLY with JSON: {"citation_ids": ["id1"], "guidance": "..."}'
        )
        try:
            llm = get_llm()
            resp = await llm.ainvoke(prompt)
            parsed = parse_json_block(resp.content)
            ids = parsed.get("citation_ids", [])
            return {
                "citations": [g for g in guidelines if g["id"] in ids] or guidelines[:2],
                "guidance": parsed.get("guidance", ""),
            }
        except Exception as exc:
            print(f"[rag] synthesize failed: {exc}")
            return {"citations": guidelines[:2], "guidance": ""}


rag_agent = RAGAgent()
