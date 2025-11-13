from fastapi import APIRouter
from fastapi import HTTPException, Query

import json
from pathlib import Path
from typing import Optional

import numpy as np
import pandas as pd

from app.services.analysis import build_summary
from app.services.data_loader import (
    load_csv,
    DRIVER_COLUMN_ALIASES,
    LAP_COLUMN_ALIASES,
    SPEED_COLUMNS,
    THROTTLE_COLUMNS,
    BRAKE_COLUMNS,
)

router = APIRouter()


@router.get("/standings")
async def get_driver_standings():
    """Return placeholder driver standings."""
    return {
        "drivers": [
            {"name": "John Doe", "position": 1, "points": 112},
            {"name": "Jane Smith", "position": 2, "points": 108},
            {"name": "Alex Lee", "position": 3, "points": 104}
        ]
    }


@router.get("/comparison")
async def compare_drivers(
    driverA: str | None = Query(default=None, description="First driver name"),
    driverB: str | None = Query(default=None, description="Second driver name"),
    track: str | None = Query(default=None, description="Track identifier")
):
    """Return a simple driver comparison payload based on the analysis summary.

    If driver names are omitted, pick the top two by bestLap.
    """
    try:
        summary = build_summary(track_id=track).to_dict()
        drivers = summary.get("driverComparisons", [])
        if not drivers:
            raise HTTPException(status_code=404, detail="No driver data available")

        # Choose drivers if not specified
        by_best = sorted(drivers, key=lambda d: d.get("bestLap", 9e9))
        a = next((d for d in drivers if d.get("name") == driverA), None) if driverA else by_best[0]
        remaining = [d for d in drivers if d is not a]
        b = next((d for d in remaining if d.get("name") == driverB), None) if driverB else (remaining[0] if remaining else None)

        if not a or not b:
            raise HTTPException(status_code=404, detail="Requested drivers not found")

        delta = round(float(b.get("bestLap", 0) - a.get("bestLap", 0)), 3)
        return {
            "track": summary.get("track"),
            "source": summary.get("source"),
            "driverA": a,
            "driverB": b,
            "deltaBestLap": delta,
            "allDrivers": drivers,
        }
    except HTTPException:
        raise
    except Exception as exc:  # pragma: no cover - defensive
        raise HTTPException(status_code=500, detail=str(exc)) from exc


def _load_track_registry() -> dict:
    reg_path = Path(__file__).resolve().parents[2] / "app" / "config" / "tracks.json"
    if not reg_path.exists():
        return {}
    with reg_path.open("r", encoding="utf-8") as f:
        return json.load(f)


def _resolve_dataframe(track: Optional[str]) -> pd.DataFrame:
    registry = _load_track_registry()
    if track and track in registry:
        entry = registry[track]
        source_dir = entry.get("source_dir")
        pattern = entry.get("lap_pattern") or "*lap_time*.csv"
        # backend root (..../backend)
        base_dir = Path(__file__).resolve().parents[4]
        src_path = Path(source_dir) if source_dir else None
        candidate_dir = src_path if (src_path and src_path.is_absolute()) else (base_dir / source_dir)
        if candidate_dir.exists():
            files = sorted(candidate_dir.rglob(pattern), key=lambda p: p.stat().st_mtime, reverse=True)
            if files:
                abs_path = files[0].as_posix()
                try:
                    return load_csv(abs_path)
                except Exception:
                    pass
    # fallback to default dataset loader via analysis build_summary side path
    # but here we only need a dataframe; reuse analysis resolution by reading env default
    from app.services.data_loader import load_default_dataset
    try:
        return load_default_dataset()
    except Exception:
        return pd.DataFrame()


def _first_column(df: pd.DataFrame, candidates: list[str]) -> Optional[str]:
    for name in candidates:
        if name in df.columns:
            return name
    return None


def _normalize_trace(values: pd.Series, length: int = 100) -> list[float]:
    if values.empty:
        return []
    values = values.astype(float)
    # Reindex to uniform grid in index-space
    idx = np.linspace(0, len(values) - 1, num=len(values))
    target_idx = np.linspace(0, len(values) - 1, num=length)
    interp = np.interp(target_idx, idx, values.to_numpy())
    return [round(float(x), 3) for x in interp]


@router.get("/overlay")
async def driver_overlay(
    driverA: Optional[str] = Query(default=None),
    driverB: Optional[str] = Query(default=None),
    track: Optional[str] = Query(default=None),
    length: int = Query(default=100, ge=20, le=500)
):
    """Return normalized overlay traces for two drivers: speed, throttle, brake, and deltas.

    Normalization: resample each driver's time-ordered samples to a fixed-length array in index space.
    """
    try:
        df = _resolve_dataframe(track)
        if df is None or df.empty:
            return {
                "track": track,
                "driverA": driverA,
                "driverB": driverB,
                "labels": list(range(1, length + 1)),
                "speed": {"a": [], "b": [], "delta": []},
                "throttle": {"a": [], "b": [], "delta": []},
                "brake": {"a": [], "b": [], "delta": []},
            }

        driver_col = _first_column(df, DRIVER_COLUMN_ALIASES) or "Driver"
        lap_col = _first_column(df, LAP_COLUMN_ALIASES) or "lap"
        speed_col = _first_column(df, SPEED_COLUMNS)
        thr_col = _first_column(df, THROTTLE_COLUMNS)
        brk_col = _first_column(df, BRAKE_COLUMNS)

        # If signals are missing, return empty arrays gracefully
        def pick_signal(col_name: Optional[str]) -> pd.Series:
            if col_name and col_name in df.columns:
                return pd.to_numeric(df[col_name], errors="coerce").dropna()
            return pd.Series(dtype=float)

        # Choose drivers: default to two best by average speed if names are not provided
        if driver_col not in df.columns:
            return {
                "track": track,
                "driverA": driverA,
                "driverB": driverB,
                "labels": list(range(1, length + 1)),
                "speed": {"a": [], "b": [], "delta": []},
                "throttle": {"a": [], "b": [], "delta": []},
                "brake": {"a": [], "b": [], "delta": []},
            }

        avg_speed_per_driver = (
            df.groupby(driver_col)[speed_col].mean(numeric_only=True) if speed_col else pd.Series(dtype=float)
        )
        ranked = list(avg_speed_per_driver.sort_values(ascending=False).index) if not avg_speed_per_driver.empty else list(df[driver_col].dropna().unique())
        a_name = driverA or (ranked[0] if ranked else None)
        b_name = driverB or (ranked[1] if len(ranked) > 1 else None)
        if not a_name or not b_name:
            return {
                "track": track,
                "driverA": a_name,
                "driverB": b_name,
                "labels": list(range(1, length + 1)),
                "speed": {"a": [], "b": [], "delta": []},
                "throttle": {"a": [], "b": [], "delta": []},
                "brake": {"a": [], "b": [], "delta": []},
            }

        def extract_driver_trace(name: str, col: Optional[str]) -> list[float]:
            if not col or col not in df.columns:
                return []
            sub = df[df[driver_col] == name]
            # Sort if both columns exist; avoid unsupported kwargs
            try:
                if (lap_col in df.columns) and ('timestamp' in df.columns):
                    sub = sub.sort_values([lap_col, 'timestamp'])
            except Exception:
                pass
            if sub.empty:
                return []
            series = pd.to_numeric(sub[col], errors='coerce').dropna()
            if series.empty:
                return []
            return _normalize_trace(series, length)

        a_speed = extract_driver_trace(a_name, speed_col)
        b_speed = extract_driver_trace(b_name, speed_col)
        a_thr = extract_driver_trace(a_name, thr_col)
        b_thr = extract_driver_trace(b_name, thr_col)
        a_brk = extract_driver_trace(a_name, brk_col)
        b_brk = extract_driver_trace(b_name, brk_col)

        def delta(a: list[float], b: list[float]) -> list[float]:
            n = min(len(a), len(b))
            return [round(a[i] - b[i], 3) for i in range(n)]

        def to_percent(arr: list[float]) -> list[float]:
            if not arr:
                return []
            mn = min(arr)
            mx = max(arr)
            if mx - mn <= 1e-9:
                return [0.0 for _ in arr]
            return [round(100.0 * (x - mn) / (mx - mn), 1) for x in arr]

        def corners_from(speed: list[float], brake: list[float]) -> list[float]:
            # Corner intensity: high when speed is low and/or brake is high
            if not speed and not brake:
                return []
            n = min(len(speed) if speed else length, len(brake) if brake else length, length)
            sp = speed[:n] if speed else [0.0] * n
            br = brake[:n] if brake else [0.0] * n
            sp_pct = to_percent(sp)
            # invert speed percentage so lower speed -> higher corner intensity
            sp_inv = [round(100.0 - v, 1) for v in sp_pct]
            br_pct = to_percent(br)
            return [round((sp_inv[i] + br_pct[i]) / 2.0, 1) for i in range(n)]

        labels = list(range(1, max(len(a_speed), len(b_speed), length) + 1))[:length]
        return {
            "track": track,
            "driverA": a_name,
            "driverB": b_name,
            "labels": labels,
            "speed": {"a": a_speed, "b": b_speed, "delta": delta(a_speed, b_speed)},
            "throttle": {"a": a_thr, "b": b_thr, "delta": delta(a_thr, b_thr)},
            "brake": {"a": a_brk, "b": b_brk, "delta": delta(a_brk, b_brk)},
            "corners": {"a": corners_from(a_speed, a_brk), "b": corners_from(b_speed, b_brk), "delta": delta(corners_from(a_speed, a_brk), corners_from(b_speed, b_brk))},
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
