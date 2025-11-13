from fastapi import APIRouter, HTTPException, Query

from app.models.analysis import AnalysisSummaryResponse
from app.services.analysis import build_summary

router = APIRouter()


@router.get("/summary", response_model=AnalysisSummaryResponse)
async def get_analysis_summary(track: str | None = Query(default=None, description="Track identifier")):
    """Return telemetry summary sourced from the default dataset when available."""
    try:
        summary = build_summary(track_id=track)
        return summary.to_dict()
    except Exception as exc:  # pragma: no cover - defensive
        raise HTTPException(status_code=500, detail=str(exc)) from exc
