import sys
import os
from pathlib import Path

# Add the backend directory to the path
sys.path.append(str(Path(__file__).parent / "backend"))

from app.services.analysis import build_summary

# Test loading barber data
print("Testing data loading for track: barber")
result = build_summary("barber")
print(f"Data source: {result.source}")
print(f"Number of lap times: {len(result.lap_times)}")
print(f"First lap time: {result.lap_times[0] if result.lap_times else 'No data'}")
print(f"Telemetry: {result.telemetry}")
