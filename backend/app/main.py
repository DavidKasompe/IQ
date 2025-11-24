import asyncio
import logging
import random

from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from .api.v1.api import api_router
from .core.config import settings


logger = logging.getLogger(__name__)


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    debug=settings.debug,
)

cors_origins = [str(origin) for origin in (settings.backend_cors_origins or [])]
# Explicitly add frontend origins to ensure they are present as strings
cors_origins.extend(["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"])

print(f"DEBUG: CORS allowed origins: {cors_origins}")

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=None, # Remove regex to rely on explicit list
    allow_credentials=True, # Enable credentials
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_v1_prefix)


@app.exception_handler(Exception)
async def general_exception_handler(request: Request, exc: Exception):  # pragma: no cover - defensive
    logger.exception("Unhandled server error", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):  # pragma: no cover - defensive
    return JSONResponse(status_code=422, content={"detail": exc.errors()})


TRACK_PROFILES = {
    "default": {
        "speed": (205, 225),
        "rpm": (5800, 6400),
        "gear": (3, 6),
        "throttle": (70, 100),
        "brake": (20, 60),
        "tireWear": (60, 85),
        "pitWindow": (4.5, 6.5),
        "lapTime": (66.5, 68.5),
        "sectorDelta": (-0.25, 0.25)
    },
    "barber": {
        "speed": (198, 214),
        "rpm": (5600, 6200),
        "gear": (3, 5),
        "throttle": (68, 96),
        "brake": (25, 62),
        "tireWear": (62, 82),
        "pitWindow": (5.0, 6.8),
        "lapTime": (67.0, 69.2),
        "sectorDelta": (-0.22, 0.21)
    },
    "cota": {
        "speed": (210, 235),
        "rpm": (5900, 6500),
        "gear": (4, 6),
        "throttle": (72, 98),
        "brake": (18, 55),
        "tireWear": (58, 80),
        "pitWindow": (4.0, 6.0),
        "lapTime": (125.0, 130.0),
        "sectorDelta": (-0.4, 0.4)
    },
    "road_america": {
        "speed": (215, 240),
        "rpm": (6000, 6600),
        "gear": (4, 6),
        "throttle": (75, 99),
        "brake": (22, 58),
        "tireWear": (55, 78),
        "pitWindow": (4.2, 6.3),
        "lapTime": (131.0, 135.0),
        "sectorDelta": (-0.35, 0.35)
    },
    "sebring": {
        "speed": (205, 228),
        "rpm": (5800, 6400),
        "gear": (3, 6),
        "throttle": (70, 97),
        "brake": (28, 63),
        "tireWear": (65, 88),
        "pitWindow": (5.2, 7.0),
        "lapTime": (127.0, 132.0),
        "sectorDelta": (-0.3, 0.3)
    }
}


def _profile_for_track(track_id: str | None) -> dict:
    if not track_id:
        return TRACK_PROFILES["default"]
    return TRACK_PROFILES.get(track_id, TRACK_PROFILES["default"])


# Approximate track centers for synthetic GPS (lat/lon)
TRACK_COORDS = {
    "barber": {"lat": 33.5302, "lon": -86.6198},
    "cota": {"lat": 30.1328, "lon": -97.6411},
    "road_america": {"lat": 43.7996, "lon": -87.9982},
    "sebring": {"lat": 27.4547, "lon": -81.3483},
    "default": {"lat": 30.1328, "lon": -97.6411},  # fallback: COTA
}

def _center_for_track(track_id: str | None) -> dict:
    if not track_id:
        return TRACK_COORDS["default"]
    return TRACK_COORDS.get(track_id, TRACK_COORDS["default"])


import csv
import json
from pathlib import Path

# Load track config to find source directories
TRACK_CONFIG_PATH = Path(__file__).resolve().parent / "config" / "tracks.json"

def _get_track_source_dir(track_id: str) -> Path | None:
    if not TRACK_CONFIG_PATH.exists():
        return None
    try:
        with open(TRACK_CONFIG_PATH, "r") as f:
            config = json.load(f)
        entry = config.get(track_id)
        if entry and "source_dir" in entry:
            # Handle absolute or relative paths
            path = Path(entry["source_dir"])
            if not path.is_absolute():
                # Assume relative to backend root
                path = Path(__file__).resolve().parent.parent / entry["source_dir"]
            return path
    except Exception as e:
        logger.error(f"Error loading track config: {e}")
    return None

def _find_telemetry_file(source_dir: Path) -> Path | None:
    if not source_dir.exists():
        return None
    # Look for the large telemetry data file
    files = list(source_dir.rglob("*telemetry_data.csv"))
    if files:
        # Sort by size (largest likely has the data) or name
        files.sort(key=lambda p: p.stat().st_size, reverse=True)
        return files[0]
    return None

@app.websocket("/ws/telemetry")
async def telemetry_ws(websocket: WebSocket):
    track_id = websocket.query_params.get("track")
    profile = _profile_for_track(track_id)
    center = _center_for_track(track_id)
    
    await websocket.accept()
    
    # Try to find real data
    csv_file = None
    source_dir = _get_track_source_dir(track_id) if track_id else None
    if source_dir:
        csv_file = _find_telemetry_file(source_dir)
        
    if csv_file:
        logger.info(f"Streaming real telemetry from {csv_file}")
        try:
            with open(csv_file, "r") as f:
                reader = csv.DictReader(f)
                
                # Buffer for grouping by timestamp
                current_timestamp = None
                packet = {}
                
                # Mapping from CSV telemetry_name to frontend keys
                # CSV names: ['accx_can', 'accy_can', 'aps', 'pbrake_r', 'pbrake_f', 'gear', 'VBOX_Long_Minutes', 'VBOX_Lat_Min', 'Steering_Angle', 'nmot', 'speed']
                field_map = {
                    "speed": "speed",
                    "aps": "throttle",
                    "pbrake_f": "brake",
                    "pbrake_r": "brake_rear", # Use max or avg later
                    "gear": "gear",
                    "nmot": "rpm",
                    "accx_can": "accX",
                    "accy_can": "accY",
                    "Steering_Angle": "steering"
                }
                
                for row in reader:
                    ts = row.get("timestamp")
                    t_name = row.get("telemetry_name")
                    t_value = row.get("telemetry_value")
                    
                    if not ts or not t_name:
                        continue
                        
                    if ts != current_timestamp:
                        if packet:
                            # Send previous packet
                            # Process brake (max of front/rear if both exist, or just front)
                            if "brake_rear" in packet:
                                packet["brake"] = max(float(packet.get("brake", 0)), float(packet.pop("brake_rear")))
                                
                            # Fill missing defaults to avoid UI glitches
                            packet.setdefault("speed", 0)
                            packet.setdefault("rpm", 0)
                            packet.setdefault("gear", 0)
                            packet.setdefault("throttle", 0)
                            packet.setdefault("brake", 0)
                            packet.setdefault("accX", 0)
                            packet.setdefault("accY", 0)
                            packet.setdefault("steering", 0)
                            
                            # Add track info
                            packet["track"] = track_id or "default"
                            
                            # Send
                            await websocket.send_json({"type": "telemetry:update", "payload": packet})
                            
                            # Control playback speed (approximate real-time)
                            # Since we don't have delta time easily, just sleep a bit
                            # Real data might be 10Hz or 60Hz. 0.05s sleep = 20Hz
                            await asyncio.sleep(0.05) 
                            
                        current_timestamp = ts
                        packet = {}
                    
                    # Add value to current packet
                    if t_name in field_map:
                        key = field_map[t_name]
                        try:
                            val = float(t_value)
                            packet[key] = val
                        except ValueError:
                            pass
                            
        except Exception as e:
            logger.error(f"Error streaming CSV: {e}")
            # Fall through to synthetic if error
            pass

    # Fallback to synthetic data if no file or file ends/errors
    logger.info("Starting synthetic telemetry stream")
    tick = 0
    prev_lat = None
    prev_lon = None
    try:
        while True:
            tick += 1
            # Synthetic GPS: small elliptical loop around track center
            lat0 = center["lat"]
            lon0 = center["lon"]
            meters_per_deg_lat = 111_320.0
            meters_per_deg_lon = meters_per_deg_lat * max(0.1, abs(__import__("math").cos(__import__("math").radians(lat0))))
            a_m = 250.0
            b_m = 150.0
            import math
            ang = (tick % 3600) * (2 * math.pi / 360.0)
            dx_m = a_m * math.cos(ang)
            dy_m = b_m * math.sin(ang)
            dlon = dx_m / meters_per_deg_lon
            dlat = dy_m / meters_per_deg_lat
            lat = lat0 + dlat
            lon = lon0 + dlon
            
            heading = None
            try:
                if prev_lat is not None and prev_lon is not None:
                    dy = (lat - prev_lat)
                    dx = (lon - prev_lon)
                    if abs(dy) > 1e-9 or abs(dx) > 1e-9:
                        angle_rad = math.atan2(dx, dy)
                        heading = (math.degrees(angle_rad) + 360.0) % 360.0
            except Exception:
                heading = None
            prev_lat, prev_lon = lat, lon

            telemetry_payload = {
                "speed": round(random.uniform(*profile["speed"]), 1),
                "rpm": random.randint(*profile["rpm"]),
                "gear": random.randint(*profile["gear"]),
                "throttle": round(random.uniform(*profile["throttle"]), 1),
                "brake": round(random.uniform(*profile["brake"]), 1),
                "tireWear": round(random.uniform(*profile["tireWear"]), 1),
                "pitWindow": round(random.uniform(*profile["pitWindow"]), 1),
                "track": track_id or "default",
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "heading": round(heading, 1) if heading is not None else None,
                # Added missing fields for synthetic data
                "accX": round(random.uniform(-1.5, 1.5), 2),
                "accY": round(random.uniform(-1.5, 1.5), 2),
                "steering": round(random.uniform(-180, 180), 1),
            }
            await websocket.send_json({"type": "telemetry:update", "payload": telemetry_payload})

            if tick % 5 == 0:
                lap_payload = {
                    "lap": tick,
                    "time": round(random.uniform(*profile["lapTime"]), 3),
                    "sectorDelta": round(random.uniform(*profile["sectorDelta"]), 3),
                    "track": track_id or "default"
                }
                await websocket.send_json({"type": "lap:update", "payload": lap_payload})

            await asyncio.sleep(1)
    except WebSocketDisconnect:
        pass
