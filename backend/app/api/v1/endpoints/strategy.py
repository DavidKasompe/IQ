from __future__ import annotations

import asyncio
import json
from typing import AsyncGenerator, List, Optional

from fastapi import APIRouter, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from ....services.llm import stream_strategy, LLMError

router = APIRouter()


class StrategyRequest(BaseModel):
    trackId: str = Field(..., description="Track identifier")
    raceType: str = Field(..., pattern="^(laps|time)$", description="Race type: laps or time")
    fuelPerLap: float = Field(..., gt=0)
    tankSize: float = Field(..., gt=0)
    pitLossSeconds: float = Field(..., ge=0)
    tireOptions: List[str] = Field(..., min_items=1)
    scenario: Optional[str] = Field(None, description="Free-text scenario notes")


SYSTEM_PROMPT = (
    "You are an expert racing strategist. Given inputs, produce a feasible pit and stint plan. "
    "First stream a compact JSON object under key 'plan' with fields: stints (array of {stint, start, end, compound, refuelLiters, targetPace}), "
    "pits (array of {lapOrTime, action, notes}), assumptions (object). After the JSON, stream a short markdown rationale."
)


async def _strategy_stream(req: StrategyRequest) -> AsyncGenerator[bytes, None]:
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {
            "role": "user",
            "content": json.dumps(
                {
                    "trackId": req.trackId,
                    "raceType": req.raceType,
                    "fuelPerLap": req.fuelPerLap,
                    "tankSize": req.tankSize,
                    "pitLossSeconds": req.pitLossSeconds,
                    "tireOptions": req.tireOptions,
                    "scenario": req.scenario or "",
                }
            ),
        },
    ]

    try:
        async for chunk in stream_strategy(messages):
            # chunk is a JSON line string already; forward as bytes
            yield chunk.encode("utf-8")
            # small delay to help proxies flush
            await asyncio.sleep(0)
    except LLMError as e:
        err = json.dumps({"type": "error", "error": str(e)}) + "\n"
        yield err.encode("utf-8")


@router.post("/stream", response_class=StreamingResponse)
async def strategy_stream_endpoint(payload: StrategyRequest, request: Request):
    return StreamingResponse(
        _strategy_stream(payload),
        media_type="application/json",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
