"""Utilities for working with track metadata configuration."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Dict, List

from ..core.config import settings


class TrackRegistryError(RuntimeError):
    """Raised when the track registry cannot be loaded."""


def _ensure_tracks_file() -> Path:
    path = settings.tracks_config_path
    if not path.exists():
        raise TrackRegistryError(f"Track configuration not found at {path}")
    return path


def load_track_registry() -> Dict[str, dict]:
    """Load the raw track registry mapping track id -> metadata dict."""
    path = _ensure_tracks_file()
    with path.open("r", encoding="utf-8") as handler:
        return json.load(handler)


def list_tracks() -> List[dict]:
    """Return track metadata as a list of dictionaries with `id` field injected."""
    registry = load_track_registry()
    result: List[dict] = []
    for track_id, meta in registry.items():
        payload = {"id": track_id, **meta}
        result.append(payload)
    return result
