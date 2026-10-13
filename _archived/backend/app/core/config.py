from __future__ import annotations

import os
from functools import lru_cache
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings:
    def __init__(self) -> None:
        # Core
        self.environment = os.getenv("ENVIRONMENT", "development")
        self.api_host = os.getenv("API_HOST", "0.0.0.0")
        self.api_port = int(os.getenv("API_PORT", "8000"))

        # LLM
        self.anthropic_api_key = os.getenv("ANTHROPIC_API_KEY", "")
        self.openai_api_key = os.getenv("OPENAI_API_KEY", "")
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.primary_llm = os.getenv("PRIMARY_LLM", "groq")  # groq | claude | gpt
        self.llm_model = os.getenv("LLM_MODEL", "llama-3.3-70b-versatile")
        self.fallback_llm_model = os.getenv("FALLBACK_LLM_MODEL", "llama-3.1-8b-instant")

        # Voice
        self.sarvam_api_key = os.getenv("SARVAM_API_KEY", "")
        self.sarvam_api_url = os.getenv("SARVAM_API_URL", "https://api.sarvam.ai")

        # Vector DB
        self.pinecone_api_key = os.getenv("PINECONE_API_KEY", "")
        self.pinecone_index = os.getenv("PINECONE_INDEX", "swasthai-icmr")
        self.pinecone_env = os.getenv("PINECONE_ENV", "")
        self.embedding_model = os.getenv(
            "EMBEDDING_MODEL", "text-embedding-3-small"
        )

        # Database / Realtime
        self.supabase_url = os.getenv("SUPABASE_URL", "")
        self.supabase_service_role_key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        self.supabase_anon_key = os.getenv("SUPABASE_ANON_KEY", "")
        self.database_url = os.getenv("DATABASE_URL", "")

        # Twilio
        self.twilio_account_sid = os.getenv("TWILIO_ACCOUNT_SID", "")
        self.twilio_auth_token = os.getenv("TWILIO_AUTH_TOKEN", "")
        self.twilio_whatsapp_from = os.getenv(
            "TWILIO_WHATSAPP_FROM", "whatsapp:+14155238886"
        )
        self.twilio_voice_from = os.getenv("TWILIO_VOICE_FROM", "")
        self.public_base_url = os.getenv("PUBLIC_BASE_URL", "")

        # Safety
        self.emergency_phone = os.getenv("EMERGENCY_PHONE", "108")

    @property
    def has_llm(self) -> bool:
        return bool(self.groq_api_key or self.anthropic_api_key or self.openai_api_key)

    @property
    def has_voice(self) -> bool:
        return bool(self.sarvam_api_key or self.openai_api_key)

    @property
    def has_vector(self) -> bool:
        return bool(self.pinecone_api_key)

    @property
    def has_db(self) -> bool:
        return bool(self.supabase_url and self.supabase_service_role_key)


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
