"""
Inference Module
================
Runs the ensemble inference pipeline:

    EfficientNetB0 softmax probs
           +
    ResNet50 softmax probs
    ──────────────────────
    final_probs = (eff_probs + res_probs) / 2   ← exact training formula

Returns the predicted class name, confidence score, and per-class probabilities.
If confidence < CONFIDENCE_THRESHOLD the system returns "Unknown Item".
"""

import torch
import torch.nn as nn

from app.model_loader import get_models, CLASS_NAMES

# Items below this threshold are flagged as unknown
CONFIDENCE_THRESHOLD = 0.55

_softmax = nn.Softmax(dim=1)


def run_ensemble_inference(image_tensor: torch.Tensor) -> dict:
    """
    Parameters
    ----------
    image_tensor : (1, 3, 224, 224) float tensor (normalised, on CPU)

    Returns
    -------
    {
        "predicted_class": str,     # class name or "Unknown Item"
        "confidence":      float,   # 0-1
        "probabilities":   dict,    # {class_name: prob, …}
        "success":         bool,
    }
    """
    effnet, resnet, device = get_models()

    image_tensor = image_tensor.to(device)

    with torch.no_grad():
        # ── EfficientNetB0 ──
        eff_logits = effnet(image_tensor)
        eff_probs  = _softmax(eff_logits)

        # ── ResNet50 ──
        res_logits = resnet(image_tensor)
        res_probs  = _softmax(res_logits)

        # ── Ensemble fusion (same formula as training notebook) ──
        final_probs = (eff_probs + res_probs) / 2

    confidence_tensor, pred_idx_tensor = torch.max(final_probs, dim=1)
    confidence = float(confidence_tensor.item())
    pred_idx   = int(pred_idx_tensor.item())

    # Per-class probability dict (rounded for JSON cleanliness)
    probs_dict = {
        CLASS_NAMES[i]: round(float(final_probs[0][i].item()), 4)
        for i in range(len(CLASS_NAMES))
    }

    # Threshold check
    if confidence < CONFIDENCE_THRESHOLD:
        return {
            "predicted_class": "Unknown Item",
            "confidence":      round(confidence, 4),
            "probabilities":   probs_dict,
            "success":         True,
        }

    return {
        "predicted_class": CLASS_NAMES[pred_idx],
        "confidence":      round(confidence, 4),
        "probabilities":   probs_dict,
        "success":         True,
    }
