# SwasthAI — Voice-First Multi-Agent Health Triage for Rural India

> A voice-first, multilingual, multi-agent AI triage system that lets rural Indians
> speak to their phone in Hindi or regional languages and receive doctor-ready
> triage guidance in under 90 seconds — no typing, no English, no app install.

Built for **NexHack 2.0** · Healthcare & Life Sciences track.

## Architecture

```
Patient Voice Note / Call
        |
        v
   Twilio Webhook  (backend/app/api/routes.py)
        |
        v
   FastAPI Backend  +  Sarvam AI Speech-to-Text
        |
        v
   LangGraph Orchestrator  ->  5 specialized agents
     - Triage Agent      (urgency classification + HARD safety rules)
     - RAG Agent         (ICMR guidelines via Pinecone)
     - Diagnosis Agent   (differential + follow-up)
     - Action Agent      (home remedy / teleconsult / 108)
     - Summary Agent     (structured JSON case)
        |
        v
   Supabase (PostgreSQL)  ->  Next.js Doctor Dashboard (realtime)
```

## Components

| Layer | Tech |
|---|---|
| Frontend | Next.js 15 + TypeScript + Tailwind CSS |
| Backend | Python 3.12 + FastAPI + Uvicorn |
| Agents | LangGraph + LangChain |
| LLM | Claude 3.5 Sonnet (primary) / GPT-4o-mini (fallback) |
| Voice | Sarvam AI STT/TTS (Whisper/OpenAI TTS fallback) |
| Vector DB | Pinecone + OpenAI embeddings |
| DB / Realtime | Supabase PostgreSQL |
| Comms | Twilio WhatsApp / Voice |

## Quick Start

### 1. Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # fill in API keys
uvicorn app.main:app --reload   # http://localhost:8000
```

### 2. Seed ICMR guidelines into Pinecone
```bash
python scripts/seed_pinecone.py
```

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev                     # http://localhost:3000
```

Open the dashboard, click a Hindi sample in the "Simulate Patient Voice Note"
panel, and watch a new case appear with urgency badge, differential diagnosis,
and ICMR citations.

## Environment Variables

See `backend/.env.example`. The app degrades gracefully:
- No LLM keys → health check reports `llm:false` (agents need keys to run).
- No Pinecone → RAG returns no citations (pipeline still runs).
- No Supabase → in-memory case store (dashboard still works for demo).

## Safety Guardrails

1. **Hard emergency rules** override LLM output (chest pain, breathlessness,
   unconsciousness, infant fever, pregnancy screening). See `app/core/safety.py`.
2. **Explicit disclaimers** on every home-remedy response.
3. **Doctor verification** — citations + transcript always shown on dashboard.

> SwasthAI is a triage and decision-support prototype. It does not replace
> professional medical advice. In an emergency, call 108.

## Demo Script (90 seconds)

1. Patient sends Hindi voice note: *"Mere bacche ko bukhar hai aur pet pe daane hain."*
2. Sarvam transcribes → appears on dashboard.
3. LangGraph agents triage (urgent), retrieve ICMR pediatrics, refine differential.
4. SwasthAI replies in Hindi with safe guidance + 108 warning.
5. Doctor dashboard lights up with case, urgency badge, differentials, citations.

## API

| Method | Path | Description |
|---|---|---|
| POST | `/triage/text` | Run pipeline from a JSON transcript |
| POST | `/triage/process` | Run pipeline from form/audio |
| GET | `/cases` | List cases |
| GET | `/cases/{id}` | Get case |
| POST | `/cases/{id}/assign` | Assign doctor |
| POST | `/cases/{id}/complete` | Complete teleconsult |
| POST | `/webhooks/twilio/whatsapp` | Twilio WhatsApp webhook |
| POST | `/webhooks/twilio/voice` | Twilio Voice webhook |
| GET | `/health` | Health + capability flags |
