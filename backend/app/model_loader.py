"""
Model Loader Module
===================
Loads EfficientNetB0 and ResNet50 models ONCE at startup.
Models are kept in memory and reused for all inference requests.

Architecture exactly mirrors training notebook:
  - EfficientNetB0: classifier[1] replaced with Linear(1280 -> 7)
  - ResNet50:       fc replaced with Linear(2048 -> 7)
"""

import os
import torch
import torch.nn as nn
from torchvision import models

# ── Class names in EXACT sorted order used by ImageFolder during training ──
CLASS_NAMES = ["CEREAL", "CHIPS", "DRINKS", "FISH", "HONEY_JAM", "PASTA", "WATER"]
NUM_CLASSES = len(CLASS_NAMES)

# ── Model weight paths (two levels up from backend/app/ → checkoutsystem/) ──
_HERE = os.path.dirname(os.path.abspath(__file__))
_ROOT = os.path.abspath(os.path.join(_HERE, "..", ".."))
EFFNET_PATH = os.path.join(_ROOT, "best_efficientnetb0.pth")
RESNET_PATH  = os.path.join(_ROOT, "best_resnet50.pth")

# ── Global singletons ──
_effnet_model = None
_resnet_model = None
_device       = None


# ---------------------------------------------------------------------------
# Device selection
# ---------------------------------------------------------------------------

def _get_device() -> torch.device:
    if torch.backends.mps.is_available():
        return torch.device("mps")
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


# ---------------------------------------------------------------------------
# Individual model builders (exact match with training notebook)
# ---------------------------------------------------------------------------

def _build_efficientnet(device: torch.device) -> nn.Module:
    """EfficientNetB0 with custom 7-class head."""
    model = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, NUM_CLASSES)
    state_dict = torch.load(EFFNET_PATH, map_location=device)
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()
    return model


def _build_resnet50(device: torch.device) -> nn.Module:
    """ResNet50 with custom 7-class head."""
    model = models.resnet50(weights=models.ResNet50_Weights.DEFAULT)
    model.fc = nn.Linear(model.fc.in_features, NUM_CLASSES)
    state_dict = torch.load(RESNET_PATH, map_location=device)
    model.load_state_dict(state_dict)
    model.to(device)
    model.eval()
    return model


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def load_models() -> None:
    """Load both models into global singletons.  Called once at app startup."""
    global _effnet_model, _resnet_model, _device

    _device = _get_device()
    print(f"[ModelLoader] Device: {_device}")

    if not os.path.isfile(EFFNET_PATH):
        raise FileNotFoundError(f"EfficientNetB0 weights not found: {EFFNET_PATH}")
    if not os.path.isfile(RESNET_PATH):
        raise FileNotFoundError(f"ResNet50 weights not found: {RESNET_PATH}")

    print("[ModelLoader] Loading EfficientNetB0 …")
    _effnet_model = _build_efficientnet(_device)
    print("[ModelLoader] EfficientNetB0 ready.")

    print("[ModelLoader] Loading ResNet50 …")
    _resnet_model = _build_resnet50(_device)
    print("[ModelLoader] ResNet50 ready.")

    print("[ModelLoader] All models loaded. System ready for inference.")


def get_models():
    """Return (effnet, resnet, device) singletons."""
    if _effnet_model is None or _resnet_model is None:
        raise RuntimeError("Models not loaded. Call load_models() first.")
    return _effnet_model, _resnet_model, _device
