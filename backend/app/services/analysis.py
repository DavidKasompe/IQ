from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import pandas as pd

from ..constants import FALLBACK_SUMMARY
from .data_loader import (
    DEFAULT_DATA_SOURCE,
    derive_telemetry_snapshot,
    load_csv,
    load_default_dataset,
    summarize_driver_performance,
    summarize_lap_times,
)


@dataclass
class AnalysisSummary:
    telemetry: dict
    lap_times: List[dict]
    driver_comparisons: List[dict]
    source: str
    track: Optional[dict] = None

    def to_dict(self) -> dict:
        return {
            "telemetry": self.telemetry,
            "lapTimes": self.lap_times,
            "driverComparisons": self.driver_comparisons,
            "source": self.source,
            "track": self.track,
        }


TRACK_REGISTRY_PATH = Path(__file__).resolve().parent.parent / "config" / "tracks.json"


def _load_track_registry() -> dict:
    if not TRACK_REGISTRY_PATH.exists():
        return {}
    with TRACK_REGISTRY_PATH.open("r", encoding="utf-8") as file:
        return json.load(file)


@dataclass
class ResolvedDataset:
    dataframe: pd.DataFrame
    source: str
    track_meta: dict


def _build_track_meta(track_id: Optional[str], entry: Optional[dict], fallback_name: str = "Default Dataset") -> dict:
    if entry:
        return {
            "id": track_id or "default",
            "name": entry.get("name", fallback_name),
            "mapAsset": entry.get("map_asset"),
            "mapPdf": entry.get("map_pdf"),
        }
    return {
        "id": track_id or "default",
        "name": fallback_name if track_id is None else f"Unknown track ({track_id})",
        "mapAsset": None,
        "mapPdf": None,
    }


def _resolve_dataset(track_id: Optional[str]) -> ResolvedDataset:
    registry = _load_track_registry()
    entry = registry.get(track_id) if track_id else None

    if track_id and track_id in registry:
        source_dir = entry.get("source_dir")
        if source_dir:
            # Default behavior: attempt to find first lap time CSV inside directory
            base_dir = Path(__file__).resolve().parent.parent.parent
            candidate_dir = base_dir / source_dir
            if candidate_dir.exists():
                pattern = entry.get("lap_pattern") or "*lap_time*.csv"
                lap_files = sorted(candidate_dir.rglob(pattern))
                if lap_files:
                    relative = lap_files[0].relative_to(base_dir)
                    dataframe = load_csv(str(relative).replace("\\", "/"))
                    track_meta = _build_track_meta(track_id, entry)
                    return ResolvedDataset(dataframe=dataframe, source=f"dataset:{track_id}", track_meta=track_meta)

    base_dir = Path(__file__).resolve().parent.parent.parent
    default_entry = registry.get("default")

    if track_id and track_id not in registry:
        source = f"fallback:unknown-track:{track_id}"
        track_meta = _build_track_meta(track_id, None)
    else:
        source = "dataset"
        track_meta = _build_track_meta(track_id, default_entry)

    df = load_default_dataset()
    if DEFAULT_DATA_SOURCE:
        source = f"dataset:{DEFAULT_DATA_SOURCE}"
    return ResolvedDataset(dataframe=df, source=source, track_meta=track_meta)


def build_summary(track_id: Optional[str] = None) -> AnalysisSummary:
    resolved: Optional[ResolvedDataset] = None
    try:
        resolved = _resolve_dataset(track_id)
        df = resolved.dataframe
        if df.empty:
            raise ValueError("Dataset is empty")

        lap_times = summarize_lap_times(df)
        if not lap_times:
            raise ValueError("Lap data is unavailable")

        telemetry = derive_telemetry_snapshot(df, FALLBACK_SUMMARY["telemetry"])
        drivers = summarize_driver_performance(df, FALLBACK_SUMMARY["driverComparisons"])

        return AnalysisSummary(
            telemetry=telemetry,
            lap_times=lap_times,
            driver_comparisons=drivers,
            source=resolved.source,
            track=resolved.track_meta,
        )
    except Exception:
        fallback_meta = resolved.track_meta if resolved else _build_track_meta(track_id, None)
        return AnalysisSummary(
            telemetry=FALLBACK_SUMMARY["telemetry"],
            lap_times=FALLBACK_SUMMARY["lapTimes"],
            driver_comparisons=FALLBACK_SUMMARY["driverComparisons"],
            source="fallback",
            track=fallback_meta,
        )
