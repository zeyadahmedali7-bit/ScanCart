"""
API Routes
==========
POST /api/predict  – receive base64 webcam frame, return ensemble prediction
GET  /api/health   – liveness probe
GET  /api/classes  – list supported grocery classes and their prices
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.preprocessing import preprocess_base64
from app.inference import run_ensemble_inference
from app.model_loader import CLASS_NAMES

router = APIRouter()

# ── Grocery prices (mock, used by frontend reference) ──
PRICES = {
    "CEREAL":    4.99,
    "CHIPS":     3.49,
    "DRINKS":    2.49,
    "FISH":      7.99,
    "HONEY_JAM": 5.99,
    "PASTA":     2.99,
    "WATER":     1.49,
}

# ── Request / Response schemas ──

class PredictRequest(BaseModel):
    image: str  # base64-encoded image (data URL or raw base64)


class PredictResponse(BaseModel):
    predicted_class: str
    confidence: float
    probabilities: dict
    success: bool


# ── Endpoints ──

@router.post("/predict", response_model=PredictResponse)
async def predict(request: PredictRequest):
    """
    Receive a webcam frame as a base64 string.
    Preprocess it, run ensemble inference, return prediction.
    """
    if not request.image:
        raise HTTPException(status_code=400, detail="No image provided.")

    try:
        tensor = preprocess_base64(request.image)
        result = run_ensemble_inference(tensor)
        return result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference error: {str(exc)}")


@router.get("/health")
def health_check():
    """Liveness probe – also returns device info."""
    from app.model_loader import _device
    return {
        "status":  "ok",
        "message": "Models loaded and ready for inference.",
        "device":  str(_device) if _device else "not loaded",
    }


@router.get("/classes")
def get_classes():
    """Return supported classes and their mock prices."""
    return {
        "classes": CLASS_NAMES,
        "prices":  PRICES,
    }
