"""Application configuration module."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import AnyHttpUrl
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "RaceIQ Backend"
    debug: bool = True

    api_v1_prefix: str = "/api/v1"

    backend_cors_origins: List[AnyHttpUrl] = [
        "http://localhost:3000",
        "http://localhost:8000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ]

    base_dir: Path = Path(__file__).resolve().parent.parent.parent
    data_dir: Path = base_dir / "data"
    tracks_config_path: Path = base_dir / "app" / "config" / "tracks.json"

    # LLM / strategy configuration (loaded from .env)
    llm_provider_url: AnyHttpUrl | None = None
    llm_api_key: str | None = None
    llm_model: str = "gpt-4o-mini"
    llm_max_tokens: int = 700
    llm_timeout_ms: int = 60000

    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=".env",
        extra="ignore",  # ignore env vars that are not declared as fields
    )


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
