"""API v1 router configuration."""

from fastapi import APIRouter

from .endpoints import analysis, driver, prediction, tracks, strategy


api_router = APIRouter()

api_router.include_router(analysis.router, prefix="/analysis", tags=["analysis"])
api_router.include_router(prediction.router, prefix="/prediction", tags=["prediction"])
api_router.include_router(driver.router, prefix="/driver", tags=["driver"])
api_router.include_router(tracks.router, prefix="/tracks", tags=["tracks"])
api_router.include_router(strategy.router, prefix="/strategy", tags=["strategy"])
