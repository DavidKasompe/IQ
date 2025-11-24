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
    # driver.py is in app/api/v1/endpoints
    # parents[0]=endpoints, [1]=v1, [2]=api, [3]=app, [4]=backend
    reg_path = Path(__file__).resolve().parents[3] / "config" / "tracks.json"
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
                    df = load_csv(abs_path)
                    # Auto-build roster by scanning nearby Results CSVs
                    def _auto_build_roster(dir_path: Path) -> dict:
                        roster_patterns = [
                            "*Results*.csv", "*Result*.csv", "*Fastest*Driver*.csv", "*Entry*.csv", "*Entrant*.csv", "*Roster*.csv",
                            "*Results*.CSV", "*Result*.CSV", "*Fastest*Driver*.CSV", "*Entry*.CSV", "*Entrant*.CSV", "*Roster*.CSV"
                        ]
                        cand: list[Path] = []
                        search_roots = [dir_path]
                        if dir_path.parent and dir_path.parent.exists():
                            search_roots.append(dir_path.parent)
                        for root in search_roots:
                            for pat in roster_patterns:
                                cand.extend(root.rglob(pat))
                        if not cand:
                            return {}
                        latest = sorted(cand, key=lambda p: p.stat().st_mtime, reverse=True)[0]
                        try:
                            rdf = pd.read_csv(latest.as_posix())
                        except Exception:
                            return {}
                        # Identify columns
                        driver_cols = ["Driver", "Driver Name", "Name", "Competitor", "Entry", "DRIVER"]
                        id_cols = [
                            "vehicle_id", "original_vehicle_id", "vehicle_number", "No", "Number", "Car No", "CarNo", "CAR", "CAR_NO"
                        ]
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

                    # Apply driver mappings (explicit + auto)
                    vehicle_roster = entry.get("vehicle_roster") or {}
                    driver_aliases = entry.get("driver_aliases") or {}
                    # Merge explicit over auto
                    if auto_roster:
                        vehicle_roster = {**auto_roster, **vehicle_roster}
                    if isinstance(vehicle_roster, dict) and 'vehicle_id' in df.columns:
                        df['Driver'] = df['vehicle_id'].astype(str).map(vehicle_roster).fillna(df['vehicle_id'].astype(str))
                    elif isinstance(vehicle_roster, dict) and 'vehicle_number' in df.columns:
                        df['Driver'] = df['vehicle_number'].astype(str).map(vehicle_roster).fillna(df.get('Driver', df['vehicle_number'].astype(str)))
                    # If there is already a driver-like column, apply aliases
                    from app.services.data_loader import DRIVER_COLUMN_ALIASES as _ALIAS
                    for col in _ALIAS:
                        if col in df.columns and isinstance(driver_aliases, dict):
                            df[col] = df[col].astype(str).map(lambda x: driver_aliases.get(x, x))
                    return df
                except Exception:
                    pass
    # fallback to default dataset loader via analysis build_summary side path
    # but here we only need a dataframe; reuse analysis resolution by reading env default
    from app.services.data_loader import load_default_dataset
    try:
        df = load_default_dataset()
        # Best-effort mapping using default track (if provided)
        if track and track in registry:
            entry = registry[track]
            vehicle_roster = entry.get("vehicle_roster") or {}
            driver_aliases = entry.get("driver_aliases") or {}
            if isinstance(vehicle_roster, dict) and 'vehicle_id' in df.columns:
                df['Driver'] = df['vehicle_id'].astype(str).map(vehicle_roster).fillna(df['vehicle_id'].astype(str))
            from app.services.data_loader import DRIVER_COLUMN_ALIASES as _ALIAS
            for col in _ALIAS:
                if col in df.columns and isinstance(driver_aliases, dict):
                    df[col] = df[col].astype(str).map(lambda x: driver_aliases.get(x, x))
        return df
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


def _find_telemetry_file(track: Optional[str]) -> Optional[Path]:
    registry = _load_track_registry()
    if track and track in registry:
        entry = registry[track]
        source_dir = entry.get("source_dir")
        base_dir = Path(__file__).resolve().parents[4]
        src_path = Path(source_dir) if source_dir else None
        candidate_dir = src_path if (src_path and src_path.is_absolute()) else (base_dir / source_dir)
        if candidate_dir.exists():
            files = sorted(candidate_dir.rglob("*telemetry_data.csv"), key=lambda p: p.stat().st_size, reverse=True)
            if files:
                return files[0]
    return None

import subprocess
import io

@router.get("/overlay")
async def driver_overlay(
    driverA: Optional[str] = Query(default=None),
    driverB: Optional[str] = Query(default=None),
    track: Optional[str] = Query(default=None),
    length: int = Query(default=100, ge=20, le=500)
):
    """Return normalized overlay traces for two drivers: speed, throttle, brake, and deltas."""
    try:
        # 1. Resolve Driver Names -> Vehicle IDs using the lap time file (fast)
        lap_df = _resolve_dataframe(track)
        if lap_df is None or lap_df.empty:
             return {
                "track": track,
                "driverA": driverA,
                "driverB": driverB,
                "labels": list(range(1, length + 1)),
                "speed": {"a": [], "b": [], "delta": []},
                "throttle": {"a": [], "b": [], "delta": []},
                "brake": {"a": [], "b": [], "delta": []},
                "corners": {"a": [], "b": [], "delta": []},
            }

        driver_col = _first_column(lap_df, DRIVER_COLUMN_ALIASES) or "Driver"
        
        # Build map: Name -> ID
        # We need vehicle_id to query the telemetry file
        name_to_id = {}
        if 'vehicle_id' in lap_df.columns and driver_col in lap_df.columns:
            # Create mapping
            mapping_df = lap_df[[driver_col, 'vehicle_id']].dropna().drop_duplicates()
            name_to_id = dict(zip(mapping_df[driver_col], mapping_df['vehicle_id']))
        
        # Determine drivers if not provided
        if not driverA or not driverB:
            # Pick top 2 by speed or just first 2
            candidates = list(name_to_id.keys())
            if not driverA and candidates: driverA = candidates[0]
            if not driverB and len(candidates) > 1: driverB = candidates[1]
            elif not driverB and candidates: driverB = candidates[0] # Compare with self if only 1

        id_a = name_to_id.get(driverA)
        id_b = name_to_id.get(driverB)

        # 2. Load Telemetry Data (Optimized with grep)
        telemetry_file = _find_telemetry_file(track)
        full_df = pd.DataFrame()

        if telemetry_file and (id_a or id_b):
            target_ids = [id for id in [id_a, id_b] if id is not None]
            
            # Field mapping for pivoting
            field_map = {
                "speed": "Speed",
                "aps": "Throttle",
                "pbrake_f": "Brake",
                "Steering_Angle": "Steering",
            }
            
            try:
                # Get header first
                header = pd.read_csv(telemetry_file, nrows=0).columns.tolist()
                
                # Construct grep pattern
                # Escape special characters if necessary, but IDs are usually safe
                pattern = "|".join([str(tid) for tid in target_ids])
                
                # Run grep
                # We use -F (fixed strings) if possible, but we need OR, so -E (extended regex)
                cmd = ["grep", "-E", pattern, str(telemetry_file)]
                
                # Run subprocess
                proc = subprocess.run(cmd, capture_output=True, text=True)
                
                if proc.returncode == 0 and proc.stdout:
                    # Read into DataFrame
                    # Use io.StringIO to treat the string as a file
                    full_df = pd.read_csv(io.StringIO(proc.stdout), names=header, header=None)
                    
                    # Filter by telemetry_name (optimization)
                    required_fields = list(field_map.keys())
                    full_df = full_df[full_df['telemetry_name'].isin(required_fields)]
                else:
                    # Fallback or empty
                    # If grep returns 1, it means no matches found
                    pass

            except Exception as e:
                print(f"Error processing telemetry file with grep: {e}")
                # Fallback to chunked read if grep fails (e.g. not found)
                try:
                    chunks = []
                    required_fields = list(field_map.keys())
                    with pd.read_csv(telemetry_file, chunksize=500000) as reader:
                        for chunk in reader:
                            filtered = chunk[chunk['vehicle_id'].isin(target_ids)]
                            if not filtered.empty:
                                filtered = filtered[filtered['telemetry_name'].isin(required_fields)]
                                chunks.append(filtered)
                    if chunks:
                        full_df = pd.concat(chunks)
                except Exception as e2:
                    print(f"Fallback failed: {e2}")

            if not full_df.empty:
                try:
                    # Pivot: index=(vehicle_id, timestamp), columns=telemetry_name, values=telemetry_value
                    # Process per driver
                    def process_driver(d_id):
                        if not d_id: return pd.DataFrame()
                        d_data = full_df[full_df['vehicle_id'] == d_id]
                        if d_data.empty: return pd.DataFrame()
                        
                        # Pivot
                        pivoted = d_data.pivot_table(
                            index='timestamp', 
                            columns='telemetry_name', 
                            values='telemetry_value', 
                            aggfunc='first'
                        )
                        # Rename columns
                        pivoted = pivoted.rename(columns=field_map)
                        return pivoted.reset_index()

                    df_a = process_driver(id_a)
                    df_b = process_driver(id_b)
                    
                    # Normalize traces
                    def get_trace(df, col):
                        if df.empty or col not in df.columns: return []
                        series = pd.to_numeric(df[col], errors='coerce').dropna()
                        return _normalize_trace(series, length)

                    a_speed = get_trace(df_a, "Speed")
                    b_speed = get_trace(df_b, "Speed")
                    a_thr = get_trace(df_a, "Throttle")
                    b_thr = get_trace(df_b, "Throttle")
                    a_brk = get_trace(df_a, "Brake")
                    b_brk = get_trace(df_b, "Brake")
                    
                    # Calculate deltas and corners
                    def delta(a, b):
                        n = min(len(a), len(b))
                        return [round(a[i] - b[i], 3) for i in range(n)]

                    def to_percent(arr):
                        if not arr: return []
                        mn, mx = min(arr), max(arr)
                        if mx - mn <= 1e-9: return [0.0 for _ in arr]
                        return [round(100.0 * (x - mn) / (mx - mn), 1) for x in arr]

                    def corners_from(speed, brake):
                        if not speed and not brake: return []
                        n = min(len(speed) if speed else length, len(brake) if brake else length, length)
                        sp = speed[:n] if speed else [0.0] * n
                        br = brake[:n] if brake else [0.0] * n
                        sp_pct = to_percent(sp)
                        sp_inv = [round(100.0 - v, 1) for v in sp_pct]
                        br_pct = to_percent(br)
                        return [round((sp_inv[i] + br_pct[i]) / 2.0, 1) for i in range(n)]

                    labels = list(range(1, length + 1))
                    
                    return {
                        "track": track,
                        "driverA": driverA,
                        "driverB": driverB,
                        "labels": labels,
                        "speed": {"a": a_speed, "b": b_speed, "delta": delta(a_speed, b_speed)},
                        "throttle": {"a": a_thr, "b": b_thr, "delta": delta(a_thr, b_thr)},
                        "brake": {"a": a_brk, "b": b_brk, "delta": delta(a_brk, b_brk)},
                        "corners": {"a": corners_from(a_speed, a_brk), "b": corners_from(b_speed, b_brk), "delta": delta(corners_from(a_speed, a_brk), corners_from(b_speed, b_brk))},
                    }
                except Exception as e:
                     print(f"Error in pivoting/processing: {e}")

        # Fallback if no telemetry file or error
        return {
            "track": track,
            "driverA": driverA,
            "driverB": driverB,
            "labels": list(range(1, length + 1)),
            "speed": {"a": [], "b": [], "delta": []},
            "throttle": {"a": [], "b": [], "delta": []},
            "brake": {"a": [], "b": [], "delta": []},
            "corners": {"a": [], "b": [], "delta": []},
        }

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
