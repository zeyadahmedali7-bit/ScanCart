"""
AI Smart Grocery Checkout System – FastAPI Backend
===================================================
Entry point.  Models are loaded ONCE on startup and kept in memory.

Run from the `backend/` directory:
    uvicorn main:app --reload --port 8000
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.model_loader import load_models
from app.routes import router

# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

app = FastAPI(
    title="AI Smart Grocery Checkout System",
    description=(
        "Ensemble EfficientNetB0 + ResNet50 grocery classification API. "
        "Send a webcam frame (base64) to /api/predict and receive the "
        "predicted grocery category with confidence score."
    ),
    version="1.0.0",
)

# ── CORS – allow the React dev server (and any origin in dev) ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ──
app.include_router(router, prefix="/api")


# ---------------------------------------------------------------------------
# Startup event – load models exactly ONCE
# ---------------------------------------------------------------------------

@app.on_event("startup")
async def startup_event():
    load_models()


# ---------------------------------------------------------------------------
# Root
# ---------------------------------------------------------------------------

@app.get("/")
def root():
    return {
        "app":     "AI Smart Grocery Checkout System",
        "version": "1.0.0",
        "docs":    "/docs",
        "predict": "POST /api/predict",
        "health":  "GET /api/health",
    }
