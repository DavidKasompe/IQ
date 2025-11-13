from fastapi import APIRouter

router = APIRouter()


@router.get("/strategy")
async def get_strategy_prediction():
    """Return placeholder pit strategy prediction."""
    return {
        "recommendedLap": 18,
        "confidence": 0.72,
        "notes": "Replace with model-driven output once the ML pipeline is integrated."
    }
