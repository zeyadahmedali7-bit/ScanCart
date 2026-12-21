#!/usr/bin/env bash
# Starts the backend (port 8000) and the frontend (port 3000) together.
# Usage: ./run.sh   (stop with Ctrl+C)
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

cd "$ROOT/backend"
[ -d venv ] || python3 -m venv venv
source venv/bin/activate
pip install -q -r requirements.txt
uvicorn main:app --reload --port 8000 &
BACKEND_PID=$!
trap 'kill $BACKEND_PID' EXIT

cd "$ROOT/frontend"
npm install
npm run dev
