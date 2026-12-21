"""
Preprocessing Module
====================
Inference-time transforms that EXACTLY match the val_test_transforms
used during training in check.ipynb:

    val_test_transforms = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std =[0.229, 0.224, 0.225]
        )
    ])

NO augmentation is applied at inference time.
"""

import io
import base64

import torch
from PIL import Image
from torchvision import transforms

# ── Exact inference transforms from notebook ──
IMG_SIZE = 224

inference_transforms = transforms.Compose([
    transforms.Resize((IMG_SIZE, IMG_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std= [0.229, 0.224, 0.225],
    ),
])


def preprocess_image_bytes(image_bytes: bytes) -> torch.Tensor:
    """
    Convert raw image bytes → normalised (1, 3, 224, 224) tensor.

    Accepts any format PIL can open (JPEG, PNG, WebP …).
    The image is converted to RGB to match training assumptions.
    """
    img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    tensor = inference_transforms(img)          # (3, 224, 224)
    tensor = tensor.unsqueeze(0)                # (1, 3, 224, 224)
    return tensor


def preprocess_base64(b64_string: str) -> torch.Tensor:
    """
    Convert a base64-encoded image string (with or without data-URL prefix)
    into a model-ready tensor.

    Handles: 'data:image/jpeg;base64,<data>' or plain '<data>'
    """
    if "," in b64_string:
        b64_string = b64_string.split(",", 1)[1]

    image_bytes = base64.b64decode(b64_string)
    return preprocess_image_bytes(image_bytes)
