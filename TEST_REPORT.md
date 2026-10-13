# TEST_REPORT.md — SWASTH AI QA pass (Aayu 2026 · Team MAVERICKS)

## Baseline (Phase 0, 2026-10-13)
- `npm run build`: PASS — 0 errors, 0 warnings of note. Routes: `/` (static), `/studio` (static), `/api/extract`, `/api/transcribe`, `/api/sessions`, `/api/sessions/[id]`.
- `npm run groundtest`: **5/5 PASS** (exact · punctuation · fuzzy remap · missing-quote flagged · Devanagari normalization). This is the floor: must not drop below 5/5.
- `npm run eval`: not present in package.json — recorded as absent, not a failure.
- Live-provider probes: Sarvam `saaras:v4` HTTP 200; Groq LLM `openai/gpt-oss-120b` returns grounded history (6/6 quotes grounded, 0 failed); Groq `whisper-large-v3` present on key; Murf voices HTTP 200.
- API lifecycle chain (extract → session draft → doctor edit → save → reload → list): 7/7 PASS.
- `/api/transcribe` silence: 503 "All speech engines unreachable — switch to Demo Mode." (graceful, human-readable).
- `/api/transcribe` demo mode: instant sample transcript, 0 ms, no network.

## Persona runs
(Phase 2 — pending Playwright suite)

## Bugs fixed
| ID | Cause | Fix | Files |
|---|---|---|---|
| B-001 | Brand string in hero + metadata | Replaced with SWASTH AI wordmark; metadata title "SWASTH AI" | src/app/layout.tsx, src/components/landing/hero.tsx |
| B-002 | Prompt omitted JSON schema | Added exact key/type contract to system prompt | src/lib/extract/prompt.ts |
| B-003 | Retired Sarvam model hardcoded | Env-driven `SARVAM_STT_MODEL`, default saaras:v4 | src/lib/stt/sarvam.ts, .env.local |
| B-004 | Whisper silence hallucination accepted | no_speech_prob guard (>0.6 ⇒ empty) | src/lib/stt/groq.ts |
| B-005 | Unavailable default LLM model | Env set to openai/gpt-oss-120b | .env.local |
| B-006 | Archived app in tsc glob | tsconfig exclude `_archived` | tsconfig.json |

## UX changes
### Phase 1 — brand correction (2026-10-13)
- Hero h1 is now the **SWASTH AI** wordmark (most prominent text on page); tagline "Every word matters." demoted to a sub-line.
- Removed "Bol Ke Batao" from hero headline, metadata title and OpenGraph title. Post-fix grep (case-insensitive) over src/app + src/components: **0 hits**.
- Hero promise (plain English): "Speak in your own language. Your doctor gets a clear, verified record." + Hindi line in Noto Sans Devanagari: "अपनी भाषा में बोलिए। डॉक्टर को साफ़ और जाँचा हुआ रिकॉर्ड मिलेगा।"
- CTAs per spec: "Start a consultation" (teal-700 fill, 48px) → /studio; "Try Demo Mode" (amber/butter outline, 51px) → /studio?demo=1 (new deep link: enters demo mode skipping consent; banner visible in ~1.2s).
- Metadata title "SWASTH AI"; description per spec. Devanagari font swapped Tiro → Noto Sans Devanagari per spec.
- Verified in-browser: h1 text, document.title, both button labels/hrefs/heights, Hindi + promise strings present, no brand string in DOM.
- Screenshots at 390/1280 px: pending a visible browser session (in-app QA browser runs hidden); structural checks recorded instead. Playwright viewport tests cover this in Phase 2.

## Regression result
(Phase 5 — pending)

## Known limitations
- Marwari is not a natively supported STT language; the 26-entry Marwari lexicon biases recognition and the LLM layer handles the rest. Must be stated honestly on stage.
- rAF-driven landing animations (globe spin, metric count-ups) cannot be visually verified in a hidden/headless tab because requestAnimationFrame is paused when `document.hidden`; verified structurally instead.
- Live microphone recording requires a real browser with mic permission; not exercisable in the in-app QA browser.
