# 🛒 ScanCart: AI Smart Grocery Checkout

A production-style full-stack AI application that uses an **ensemble of EfficientNetB0 + ResNet50** to classify grocery items from a live webcam feed in real-time.

---

## Project Structure

```
checkoutsystem/
├── check.ipynb                 ← Original training notebook (do not re-run)
├── best_efficientnetb0.pth     ← Trained EfficientNetB0 weights (download from Releases)
├── best_resnet50.pth           ← Trained ResNet50 weights (download from Releases)
├── custom_grocery_dataset/     ← Raw dataset (not in the repo)
├── grocery_split_dataset/      ← Train/val/test splits (not in the repo)
├── run.sh                      ← Starts backend + frontend in one command
│
├── backend/                    ← FastAPI backend
│   ├── main.py                 ← App entry point
│   ├── requirements.txt        ← Python dependencies
│   └── app/
│       ├── __init__.py
│       ├── model_loader.py     ← Loads both models once at startup
│       ├── preprocessing.py    ← Exact inference transforms from notebook
│       ├── inference.py        ← Ensemble fusion (eff + res) / 2
│       └── routes.py           ← POST /api/predict, GET /api/health
│
├── frontend/                   ← React + Vite frontend
│   ├── package.json
│   ├── vite.config.js          ← Proxies /api → localhost:8000
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx             ← Root component + state management
│       ├── App.css             ← Full design system (dark grocery theme)
│       └── components/
│           ├── WebcamView.jsx  ← Live webcam + SPACE-to-scan
│           ├── ScanStatus.jsx  ← Confidence bar + probability breakdown
│           └── Basket.jsx      ← Cart, totals, receipt download
│
└── README.md
```

---

## Grocery Classes & Prices

| Class      | Display Name | Price  |
|------------|--------------|--------|
| CEREAL     | Cereal       | $4.99  |
| CHIPS      | Chips        | $3.49  |
| DRINKS     | Drinks       | $2.49  |
| FISH       | Fish         | $7.99  |
| HONEY_JAM  | Honey / Jam  | $5.99  |
| PASTA      | Pasta        | $2.99  |
| WATER      | Water        | $1.49  |

---

## Setup & Installation

### Prerequisites

- Python 3.10+
- Node.js 18+ and npm
- The two trained models. They are too large for the repo, so download
  `best_efficientnetb0.pth` and `best_resnet50.pth` from the
  [**Releases page**](../../releases/latest) and put them in the project's root folder
  (next to `backend/` and `frontend/`).

> **Dataset:** the ~4,800 training images (7 classes) are not included in the repo.
> You only need them to re-train with `check.ipynb`; the app itself runs with the released models.

### Quick start

```bash
./run.sh          # installs everything and starts backend (:8000) + frontend (:3000)
```

Or start each part by hand:

---

### 1. Backend

```bash
# Navigate to backend folder
cd backend

# (Recommended) Create a virtual environment
python -m venv venv
source venv/bin/activate        # macOS / Linux
# venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Start the server
uvicorn main:app --reload --port 8000
```

You should see:
```
[ModelLoader] Device: mps          ← or cuda / cpu
[ModelLoader] Loading EfficientNetB0 …
[ModelLoader] EfficientNetB0 ready.
[ModelLoader] Loading ResNet50 …
[ModelLoader] ResNet50 ready.
[ModelLoader] All models loaded. System ready for inference.
INFO:     Uvicorn running on http://127.0.0.1:8000
```

API docs available at: http://localhost:8000/docs

---

### 2. Frontend

Open a **new terminal tab**:

```bash
# Navigate to frontend folder
cd frontend

# Install npm packages (first time only)
npm install

# Start the dev server
npm run dev
```

Open your browser at: **http://localhost:3000**

---

## How to Use

1. Open **http://localhost:3000** in your browser.
2. Allow camera access when prompted.
3. Hold a grocery item in front of your webcam.
4. Press **SPACE** (or click **📷 Scan Item**).
5. The AI ensemble analyses the frame and returns a prediction.
6. If confidence ≥ 55%, the item is added to your basket automatically.
7. The basket accumulates items, shows quantities, prices, and a running total.
8. Click **🧾 Download Receipt** to save a text receipt with timestamp.
9. Click **🗑 Clear Basket** to reset.

---

## Technical Details

### Preprocessing Pipeline (identical to training)

```python
transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(
        mean=[0.485, 0.456, 0.406],
        std= [0.229, 0.224, 0.225]
    )
])
```

### Ensemble Fusion

```python
final_probs = (efficientnet_softmax_probs + resnet50_softmax_probs) / 2
```

### Confidence Threshold

Items with `max(final_probs) < 0.55` are returned as **"Unknown Item"** and are not added to the basket.

### API Endpoint

```
POST /api/predict
Content-Type: application/json

{
  "image": "<base64-encoded JPEG, with or without data-URL prefix>"
}
```

Response:
```json
{
  "predicted_class": "CEREAL",
  "confidence": 0.9412,
  "probabilities": {
    "CEREAL": 0.9412,
    "CHIPS": 0.0231,
    ...
  },
  "success": true
}
```

---

## Model Performance (from notebook)

| Model          | Val Accuracy |
|----------------|-------------|
| EfficientNetB0 | 97.55%      |
| ResNet50       | 97.20%      |
| **Ensemble**   | **≥ 97.5%** |

---

## Troubleshooting

**Models not found**
> Download `best_efficientnetb0.pth` and `best_resnet50.pth` from the Releases page and put them in the project root (same level as `backend/` and `frontend/`).

**Camera not working**
> Make sure to allow camera permissions in your browser. Try using Chrome or Firefox.

**Backend not reachable**
> Make sure the backend is running on port 8000 before opening the frontend. The Vite dev server proxies `/api` requests automatically.

**Slow first inference**
> The first request may be slightly slower as PyTorch initialises the computation graph. Subsequent requests are fast.

---

## Tech Stack

PyTorch · torchvision · FastAPI · React 18 · Vite

## License

[MIT](LICENSE) © 2026 Zeyad Gebril
