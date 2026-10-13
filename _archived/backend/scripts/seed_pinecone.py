from __future__ import annotations

import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

from app.core.config import settings  # noqa: E402

EMBED_MODEL = "BAAI/bge-small-en-v1.5"
EMBED_DIM = 384


async def main():
    from fastembed import TextEmbedding

    path = os.path.join(
        os.path.dirname(__file__), "..", "data", "icmr", "icmr_sample.json"
    )
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    embedder = TextEmbedding(model_name=EMBED_MODEL)
    print(f"[seed] embedding {len(data['guidelines'])} ICMR chunks with {EMBED_MODEL}...")

    vectors = []
    texts = [g["text"] for g in data["guidelines"]]
    embeddings = list(embedder.embed(texts))
    for i, (g, vec) in enumerate(zip(data["guidelines"], embeddings)):
        vectors.append(
            {
                "id": f"icmr-{i}",
                "values": vec.tolist(),
                "metadata": {
                    "title": g["title"],
                    "section": g["section"],
                    "source": g["source"],
                    "page": g.get("page"),
                    "url": g.get("url", ""),
                    "text": g["text"],
                },
            }
        )

    import pinecone
    from pinecone import ServerlessSpec

    pc = pinecone.Pinecone(api_key=settings.pinecone_api_key)
    existing = [i.name for i in pc.list_indexes()]
    if settings.pinecone_index not in existing:
        print(f"[seed] creating Pinecone index '{settings.pinecone_index}' ({EMBED_DIM}d)...")
        pc.create_index(
            name=settings.pinecone_index,
            dimension=EMBED_DIM,
            metric="cosine",
            spec=ServerlessSpec(cloud="aws", region="us-east-1"),
        )
        import time
        time.sleep(5)

    index = pc.Index(settings.pinecone_index)
    index.upsert(vectors=vectors)
    print(f"[seed] upserted {len(vectors)} ICMR guideline chunks to Pinecone index '{settings.pinecone_index}'.")


if __name__ == "__main__":
    asyncio.run(main())
