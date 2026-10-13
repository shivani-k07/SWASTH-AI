from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Any, Optional

from app.core.config import settings


class CaseStore:
    """Persistence layer. Uses Supabase if configured, else in-memory store."""

    def __init__(self) -> None:
        self.use_supabase = settings.has_db
        self._mem: dict[str, dict[str, Any]] = {}
        self._client = None
        if self.use_supabase:
            from supabase import create_client

            self._client = create_client(
                settings.supabase_url, settings.supabase_service_role_key
            )

    def _now(self) -> str:
        return datetime.now(timezone.utc).isoformat()

    async def create_case(self, data: dict[str, Any]) -> dict[str, Any]:
        case_id = data.get("id") or str(uuid.uuid4())
        data["id"] = case_id
        data.setdefault("status", "pending")
        data.setdefault("created_at", self._now())
        data.setdefault("updated_at", self._now())
        if self.use_supabase:
            self._client.table("cases").insert(data).execute()
        else:
            self._mem[case_id] = data
        return data

    async def update_case(self, case_id: str, data: dict[str, Any]) -> None:
        data["updated_at"] = self._now()
        if self.use_supabase:
            self._client.table("cases").update(data).eq("id", case_id).execute()
        else:
            # find by id or case_id
            key = None
            for k, v in self._mem.items():
                if v.get("id") == case_id or v.get("case_id") == case_id:
                    key = k
                    break
            if key:
                self._mem[key] = {**self._mem[key], **data}
            else:
                # fallback: create with provided id
                self._mem[case_id] = {**self._mem.get(case_id, {}), **data}

    async def get_case(self, case_id: str) -> Optional[dict[str, Any]]:
        if self.use_supabase:
            res = (
                self._client.table("cases")
                .select("*")
                .eq("case_id", case_id)
                .limit(1)
                .execute()
            )
            if res.data:
                return res.data[0]
            # fallback: also try matching the 'id' column
            res = (
                self._client.table("cases")
                .select("*")
                .eq("id", case_id)
                .limit(1)
                .execute()
            )
            return res.data[0] if res.data else None
        # in-memory: search both keys
        for c in self._mem.values():
            if c.get("case_id") == case_id or c.get("id") == case_id:
                return c
        return None

    async def list_cases(self, status: Optional[str] = None) -> list[dict[str, Any]]:
        if self.use_supabase:
            q = self._client.table("cases").select("*").order("created_at", desc=True)
            if status:
                q = q.eq("status", status)
            return q.execute().data
        items = list(self._mem.values())
        if status:
            items = [i for i in items if i.get("status") == status]
        items.sort(key=lambda x: x.get("created_at", ""), reverse=True)
        return items


case_store = CaseStore()
