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
            # Support absolute source_dir, otherwise resolve relative to backend root
            base_dir = Path(__file__).resolve().parent.parent.parent
            src_path = Path(source_dir)
            candidate_dir = src_path if src_path.is_absolute() else (base_dir / source_dir)
            if candidate_dir.exists():
                pattern = entry.get("lap_pattern") or "*lap_time*.csv"
                lap_files = sorted(candidate_dir.rglob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
                if lap_files:
                    # Load CSV (absolute path allowed by load_csv)
                    dataframe = load_csv(lap_files[0].as_posix())
                    # Auto-build roster from nearby Results files
                    def _auto_build_roster(dir_path: Path) -> dict:
                        pats = ["*Results*.csv", "*Result*.csv", "*Fastest*Driver*.csv", "*Entry*.csv", "*Entrant*.csv", "*Roster*.csv"]
                        cands = []
                        for pat in pats:
                            cands.extend(dir_path.rglob(pat))
                        if not cands:
                            return {}
                        latest = sorted(cands, key=lambda p: p.stat().st_mtime, reverse=True)[0]
                        try:
                            rdf = pd.read_csv(latest.as_posix())
                        except Exception:
                            return {}
                        driver_cols = ["Driver", "Driver Name", "Name", "Competitor", "Entry", "DRIVER"]
                        id_cols = ["vehicle_id", "original_vehicle_id", "vehicle_number", "No", "Number", "Car No", "CarNo", "CAR", "CAR_NO"]
                        dcol = next((c for c in driver_cols if c in rdf.columns), None)
                        icol = next((c for c in id_cols if c in rdf.columns), None)
                        if not dcol or not icol:
                            return {}
                        mapping = {}
                        for _, row in rdf[[icol, dcol]].dropna().iterrows():
                            key = str(row[icol]).strip()
                            val = str(row[dcol]).strip()
                            if key:
                                mapping[key] = val
                        return mapping

                    auto_roster = _auto_build_roster(candidate_dir)
                    vehicle_roster = entry.get("vehicle_roster") or {}
                    driver_aliases = entry.get("driver_aliases") or {}
                    if auto_roster:
                        vehicle_roster = {**auto_roster, **vehicle_roster}
                    # Apply roster using vehicle_id or vehicle_number
                    if isinstance(vehicle_roster, dict) and 'vehicle_id' in dataframe.columns:
                        dataframe['Driver'] = dataframe['vehicle_id'].astype(str).str.strip().map(vehicle_roster).fillna(dataframe['vehicle_id'].astype(str))
                    elif isinstance(vehicle_roster, dict) and 'vehicle_number' in dataframe.columns:
                        dataframe['Driver'] = dataframe['vehicle_number'].astype(str).map(vehicle_roster).fillna(dataframe.get('Driver', dataframe['vehicle_number'].astype(str)))
                    # Apply driver aliases if present
                    from .data_loader import DRIVER_COLUMN_ALIASES as _ALIAS
                    for col in _ALIAS:
                        if col in dataframe.columns and isinstance(driver_aliases, dict):
                            dataframe[col] = dataframe[col].astype(str).map(lambda x: driver_aliases.get(x, x))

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
        print(f"[DEBUG] build_summary called with track_id: {track_id}")
        resolved = _resolve_dataset(track_id)
        df = resolved.dataframe
        print(f"[DEBUG] Retrieved dataframe with {len(df)} rows, columns: {list(df.columns)[:10]}")
        if df.empty:
            raise ValueError("Dataset is empty")

        lap_times = summarize_lap_times(df)
        if not lap_times:
            raise ValueError("Lap data is unavailable")

        telemetry = derive_telemetry_snapshot(df, FALLBACK_SUMMARY["telemetry"])
        drivers = summarize_driver_performance(df, FALLBACK_SUMMARY["driverComparisons"])
        print(f"[DEBUG] Found {len(drivers)} drivers: {[d['name'] for d in drivers[:5]]}")

        return AnalysisSummary(
            telemetry=telemetry,
            lap_times=lap_times,
            driver_comparisons=drivers,
            source=resolved.source,
            track=resolved.track_meta,
        )
    except Exception as e:
        print(f"[DEBUG] Error in build_summary: {e}, falling back to FALLBACK_SUMMARY")
        import traceback
        traceback.print_exc()
        fallback_meta = resolved.track_meta if resolved else _build_track_meta(track_id, None)
        return AnalysisSummary(
            telemetry=FALLBACK_SUMMARY["telemetry"],
            lap_times=FALLBACK_SUMMARY["lapTimes"],
            driver_comparisons=FALLBACK_SUMMARY["driverComparisons"],
            source="fallback",
            track=fallback_meta,
        )
