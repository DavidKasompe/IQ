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

cors_origins = [str(origin) for origin in (settings.backend_cors_origins or ["*"])]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_origin_regex=".*",
    allow_credentials=False,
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


@app.websocket("/ws/telemetry")
async def telemetry_ws(websocket: WebSocket):
    track_id = websocket.query_params.get("track")
    profile = _profile_for_track(track_id)
    center = _center_for_track(track_id)
    await websocket.accept()
    tick = 0
    prev_lat = None
    prev_lon = None
    try:
        while True:
            tick += 1
            # Synthetic GPS: small elliptical loop around track center
            # Rough conversion: ~111,320 meters per degree lat; lon scales by cos(lat)
            lat0 = center["lat"]
            lon0 = center["lon"]
            meters_per_deg_lat = 111_320.0
            meters_per_deg_lon = meters_per_deg_lat * max(0.1, abs(__import__("math").cos(__import__("math").radians(lat0))))
            # ellipse radii in meters (tight loop on map)
            a_m = 250.0  # east-west
            b_m = 150.0  # north-south
            import math
            ang = (tick % 3600) * (2 * math.pi / 360.0)
            dx_m = a_m * math.cos(ang)
            dy_m = b_m * math.sin(ang)
            dlon = dx_m / meters_per_deg_lon
            dlat = dy_m / meters_per_deg_lat
            lat = lat0 + dlat
            lon = lon0 + dlon
            # Heading (degrees, 0=north, clockwise) from previous point
            heading = None
            try:
                if prev_lat is not None and prev_lon is not None:
                    import math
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
                # Synthetic GPS fields
                "lat": round(lat, 6),
                "lon": round(lon, 6),
                "heading": round(heading, 1) if heading is not None else None,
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
