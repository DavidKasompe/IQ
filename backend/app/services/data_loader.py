from __future__ import annotations

import os
from copy import deepcopy
from pathlib import Path
from statistics import mean
from typing import List, Optional

import pandas as pd
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DATA_DIR = BASE_DIR / "data"

load_dotenv()

DEFAULT_DATA_SOURCE = os.getenv("DATA_SOURCE", "barber.csv")

LAP_COLUMN_ALIASES = [
    "lap",  # Matches your CSV
    "Lap",
    "LapNumber",
    "Lap Number",
    "LapNum",
    "Lap #",
]

LAP_TIME_COLUMN_ALIASES = [
    "timestamp",  # Will parse this from your CSV
    "LapTimeSeconds",
    "LapTime",
    "Lap Time",
    "Lap_Time",
    "Lap Time (s)",
    "LapTime(s)",
    "Time",
    "Lap Duration",
]

SECTOR_DELTA_ALIASES = [
    "SectorDelta",
    "Sector Delta",
    "LapDelta",
    "Lap Delta",
    "Delta",
]

DRIVER_COLUMN_ALIASES = [
    "Driver",
    "Driver Name",
    "DriverName",
    "Name",
    "Driver Identifier",
    "Competitor",
]

SPEED_COLUMNS = ["Speed", "SpeedKPH", "Speed (kph)", "Velocity", "KMH"]
THROTTLE_COLUMNS = ["Throttle", "Throttle %", "ThrottlePercent"]
BRAKE_COLUMNS = ["Brake", "Brake %", "BrakePercent", "BRAKE"]
RPM_COLUMNS = ["RPM", "EngineRPM"]
GEAR_COLUMNS = ["Gear", "CurrentGear"]
TIRE_WEAR_COLUMNS = ["TireWear", "TyreWear", "Tire Wear"]


def load_csv(name: str) -> pd.DataFrame:
    file_path = Path(name)
    if not file_path.is_absolute():
        file_path = DATA_DIR / name
    if not file_path.exists():
        raise FileNotFoundError(f"CSV file not found: {file_path}")
    
    # Read CSV with timestamp parsing
    df = pd.read_csv(file_path, parse_dates=['timestamp'])
    
    # Calculate lap times from timestamps if needed
    if 'timestamp' in df.columns and 'lap' in df.columns:
        df = df.sort_values(['vehicle_id', 'lap', 'timestamp'])
        df['lap_time'] = df.groupby(['vehicle_id', 'lap'])['timestamp'].diff().dt.total_seconds()
        
    return df


def load_default_dataset() -> pd.DataFrame:
    return load_csv(DEFAULT_DATA_SOURCE)


def _find_column(df: pd.DataFrame, aliases: List[str]) -> Optional[str]:
    for alias in aliases:
        if alias in df.columns:
            return alias
    return None


def _parse_time_to_seconds(value) -> Optional[float]:
    if value is None:
        return None
    if isinstance(value, (int, float)):
        return float(value)
    if isinstance(value, str):
        stripped = value.strip()
        if not stripped:
            return None
        parts = stripped.split(":")
        try:
            if len(parts) == 1:
                return float(parts[0])
            total = 0.0
            for part in parts:
                total = total * 60 + float(part)
            return total
        except ValueError:
            return None
    return None


def summarize_lap_times(df: pd.DataFrame) -> List[dict]:
    try:
        # If we've already calculated lap times in load_csv
        if 'lap_time' in df.columns:
            lap_times = df[df['lap_time'].notna()].groupby('lap')['lap_time'].agg(['min', 'count'])
            lap_times = lap_times.reset_index()
            lap_times = lap_times.rename(columns={'min': 'time', 'count': 'samples'})
            lap_times = lap_times.sort_values('lap')
            
            return [{
                'lap': int(row['lap']),
                'time': round(float(row['time']), 3),
                'sectorDelta': 0.0  # We'll calculate this later if needed
            } for _, row in lap_times.iterrows()][:20]  # Limit to first 20 laps
            
        # Fallback to original logic if lap_time not available
        lap_column = _find_column(df, LAP_COLUMN_ALIASES)
        time_column = _find_column(df, LAP_TIME_COLUMN_ALIASES)
        
        if not lap_column or not time_column:
            return []
            
        df["_time_seconds"] = df[time_column].apply(_parse_time_to_seconds)
        lap_times = []
        
        for lap_num, group in df.groupby(lap_column):
            best_time = group["_time_seconds"].min()
            lap_times.append({
                "lap": int(lap_num),
                "time": round(float(best_time), 3),
                "sectorDelta": 0.0
            })
            
        lap_times.sort(key=lambda x: x["lap"])
        return lap_times[:20]
        
    except Exception as e:
        print(f"Error processing lap times: {e}")
        import traceback
        traceback.print_exc()
        return []


def _average_for_columns(df: pd.DataFrame, columns: List[str]) -> Optional[float]:
    data: List[float] = []
    for column in columns:
        if column in df.columns:
            series = df[column].dropna()
            for value in series:
                try:
                    numeric_value = float(value)
                except (TypeError, ValueError):
                    continue
                data.append(numeric_value)
    if not data:
        return None
    return mean(data)


def derive_telemetry_snapshot(df: pd.DataFrame, fallback: Optional[dict] = None) -> dict:
    snapshot = deepcopy(fallback) if fallback is not None else {}

    speed_avg = _average_for_columns(df, SPEED_COLUMNS)
    throttle_avg = _average_for_columns(df, THROTTLE_COLUMNS)
    brake_avg = _average_for_columns(df, BRAKE_COLUMNS)
    rpm_avg = _average_for_columns(df, RPM_COLUMNS)
    gear_avg = _average_for_columns(df, GEAR_COLUMNS)
    tire_wear_avg = _average_for_columns(df, TIRE_WEAR_COLUMNS)

    if speed_avg is not None:
        snapshot["speed"] = round(speed_avg, 1)
    if throttle_avg is not None:
        snapshot["throttle"] = round(throttle_avg, 1)
    if brake_avg is not None:
        snapshot["brake"] = round(brake_avg, 1)
    if rpm_avg is not None:
        snapshot["rpm"] = round(rpm_avg)
    if gear_avg is not None:
        snapshot["gear"] = round(gear_avg)
    if tire_wear_avg is not None:
        snapshot["tireWear"] = round(tire_wear_avg, 1)

    return snapshot


def summarize_driver_performance(df: pd.DataFrame, fallback: Optional[List[dict]] = None) -> List[dict]:
    driver_col = _find_column(df, DRIVER_COLUMN_ALIASES)
    if driver_col is None:
        return deepcopy(fallback) if fallback is not None else []

    lap_col = _find_column(df, LAP_COLUMN_ALIASES)
    time_col = _find_column(df, LAP_TIME_COLUMN_ALIASES)

    if not lap_col or not time_col:
        return deepcopy(fallback) if fallback is not None else []

    speeds_col = _find_column(df, SPEED_COLUMNS)

    driver_groups = {}
    for _, row in df.iterrows():
        driver_name = str(row[driver_col]).strip()
        if not driver_name:
            continue

        time_seconds = _parse_time_to_seconds(row[time_col])
        if time_seconds is None:
            continue

        speed_value = None
        if speeds_col is not None:
            speed_value = row[speeds_col]
            try:
                speed_value = float(speed_value)
            except (TypeError, ValueError):
                speed_value = None

        stats = driver_groups.setdefault(
            driver_name,
            {
                "bestLap": None,
                "speeds": [],
            },
        )

        if stats["bestLap"] is None or time_seconds < stats["bestLap"]:
            stats["bestLap"] = time_seconds

        if speed_value is not None:
            stats["speeds"].append(speed_value)

    summary = []
    for name, stats in driver_groups.items():
        best_lap = stats["bestLap"]
        if best_lap is None:
            continue
        avg_speed = mean(stats["speeds"]) if stats["speeds"] else None
        summary.append(
            {
                "name": name,
                "role": "Driver",
                "bestLap": round(best_lap, 3),
                "avgSpeed": round(avg_speed, 1) if avg_speed is not None else None,
            }
        )

    if not summary:
        return deepcopy(fallback) if fallback is not None else []

    summary.sort(key=lambda item: item["bestLap"])
    return summary
