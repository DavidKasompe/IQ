import json
import logging
from typing import Any, AsyncGenerator

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from ..services.llm import stream_strategy

router = APIRouter()
logger = logging.getLogger(__name__)

class TelemetryAnalysisRequest(BaseModel):
    track: str
    lap_time: float | None = None
    sector_times: dict[str, float] | None = None
    telemetry_snapshot: dict[str, Any] | None = None
    query: str | None = None

@router.post("/telemetry")
async def analyze_telemetry(request: TelemetryAnalysisRequest) -> StreamingResponse:
    """
    Analyze telemetry data and provide insights acting as a Race Engineer.
    Returns a streaming response with the AI's analysis.
    """
    try:
        # Construct the system prompt
        system_prompt = (
            "You are an expert Race Engineer for a top-tier motorsport team. "
            "Your goal is to analyze telemetry data and provide concise, actionable advice to the driver. "
            "Focus on braking points, throttle application, and cornering lines. "
            "Be direct and professional. Use technical terms where appropriate but keep it understandable."
        )

        # Construct the user message with data
        user_content = f"Track: {request.track}\n"
        if request.lap_time:
            user_content += f"Lap Time: {request.lap_time}s\n"
        if request.sector_times:
            user_content += f"Sector Times: {json.dumps(request.sector_times)}\n"
        if request.telemetry_snapshot:
            user_content += f"Telemetry Snapshot: {json.dumps(request.telemetry_snapshot)}\n"
        
        if request.query:
            user_content += f"\nDriver Question: {request.query}\n"
        else:
            user_content += "\nPlease analyze my current performance and suggest improvements."

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_content}
        ]

        return StreamingResponse(
            stream_strategy(messages),
            media_type="application/x-ndjson"
        )

    except Exception as e:
        logger.exception("Analysis request failed")
        raise HTTPException(status_code=500, detail=str(e))
