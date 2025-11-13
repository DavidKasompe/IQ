"""Pydantic schemas for track metadata endpoints."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


class TrackInfo(BaseModel):
    id: str
    name: str
    mapAsset: Optional[str] = None
    mapPdf: Optional[str] = None
