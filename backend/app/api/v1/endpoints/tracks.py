"""Track metadata endpoints."""

from __future__ import annotations

from fastapi import APIRouter

from app.models.track import TrackInfo
from app.services import tracks as track_service

router = APIRouter()


@router.get("/", response_model=list[TrackInfo])
async def list_available_tracks() -> list[TrackInfo]:
    """Return the configured track metadata entries."""
    raw_tracks = track_service.list_tracks()
    return [TrackInfo(**track) for track in raw_tracks]
