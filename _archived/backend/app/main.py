from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import app as api_app

app = api_app

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=__import__("app.core.config", fromlist=["settings"]).settings.api_host,
        port=__import__("app.core.config", fromlist=["settings"]).settings.api_port,
        reload=True,
    )
