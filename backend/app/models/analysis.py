"""Pydantic schemas for analysis endpoints."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel


class TrackMeta(BaseModel):
    id: str
    name: str
    mapAsset: Optional[str] = None
    mapPdf: Optional[str] = None


class TelemetrySnapshot(BaseModel):
    speed: float
    rpm: int
    gear: int
    throttle: float
    brake: float
    tireWear: float
    pitWindow: float


class LapTime(BaseModel):
    lap: int
    time: float
    sectorDelta: float


class DriverComparison(BaseModel):
    name: str
    role: str
    bestLap: float
    avgSpeed: Optional[float] = None


class AnalysisSummaryResponse(BaseModel):
    telemetry: TelemetrySnapshot
    lapTimes: List[LapTime]
    driverComparisons: List[DriverComparison]
    source: str
    track: TrackMeta
