# BUGS.md — SWASTH AI QA pass (Aayu 2026 · Team MAVERICKS)

Severity: BLOCKER (cannot demo) · HIGH (wrong result or confusing) · MEDIUM (rough edge) · LOW (cosmetic)

| ID | Sev | Persona | Bug | Status |
|---|---|---|---|---|
| B-001 | HIGH | J-1 Judge | Landing hero headline and page metadata showed "Bol Ke Batao" as the product name (layout.tsx:15,29; hero.tsx:81). Brand rule: product is SWASTH AI; "Bol Ke Batao" is only the problem-statement title and must not appear in UI/metadata. | FIXED (Phase 1) |
| B-002 | HIGH | D-1 Dr. Iyer | Extraction system prompt never stated the JSON field names, so any live LLM reply failed Zod validation ("Schema validation failed"). Path was untested because demo mode used the deterministic fallback. | FIXED — exact schema contract added to src/lib/extract/prompt.ts |
| B-003 | HIGH | P-1 Ramesh | Sarvam STT hardcoded retired model `saaras:v2` → primary STT always HTTP 400, silently falling to Groq. | FIXED — model now env-driven `SARVAM_STT_MODEL=saaras:v4` (src/lib/stt/sarvam.ts:8) |
| B-004 | HIGH | P-1 Ramesh | Groq whisper hallucinated a word ("झाल") from pure silence (no_speech_prob 0.70) and the route returned it as a valid transcript — invented text, an R1/R2 hazard. | FIXED — no-speech guard in src/lib/stt/groq.ts; silence now yields graceful 503 "switch to Demo Mode" |
| B-005 | MEDIUM | D-1 Dr. Iyer | `LLM_MODEL` default `llama-3.3-70b-versatile` not available on the provisioned Groq key → 404 model_not_found. | FIXED — set to `openai/gpt-oss-120b` in .env.local (env-configured, not hardcoded) |
| B-006 | LOW | — | `_archived/` legacy app was type-checked by `next build` and failed it. | FIXED — excluded in tsconfig.json |
| B-007 | LOW | — | Client-side `console.log` of WAV size in src/components/recorder.tsx:97. | ACCEPTED — dev diagnostic; not in src/app/api (regression rule h only bans api logs) |
| B-008 | MEDIUM | J-1 Judge | Murf Falcon TTS key provisioned but the product has no TTS path (archived VoiceSimulator was text-only). Key validated (HTTP 200 /v1/speech/voices) and documented in .env.local as commented `MURF_API_KEY`. | ACCEPTED — out of v2 product scope; wire only if a spoken-voice feature is requested |
| B-009 | LOW | — | Server-side `console.log` diagnostics in src/lib/stt/chain.ts (4 hits). | ACCEPTED — intentional latency/failure logging, server-only |

## Phase 0 string sweep (recorded, not all fixed)
- "Bol Ke Batao" (case-insensitive): 3 hits — layout.tsx:15, layout.tsx:29, hero.tsx:81 → all FIXED in Phase 1. Post-fix grep: 0 hits in src/app and src/components.
- "undefined": 12 hits — all legitimate type guards / optional types (transcript-panel, verify, recorder, store, wav, webspeech, utils, field-card).
- "NaN": 0 hits.
- "TODO": 0 hits.
- "console.log": 5 hits — 4 in src/lib/stt/chain.ts (server), 1 in src/components/recorder.tsx (client). 0 in src/app/api (regression rule h satisfied).
- ": any": 0 hits.
