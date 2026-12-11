import io

import pandas as pd
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from src.predict import SentimentPredictor

app = FastAPI(
    title="Vietnamese Sentiment Analysis API",
    description="API for Vietnamese Sentiment Analysis",
    version="1.0.0",
)

# Allow frontend (React / Vite) to call this local API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:5173",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["*"],
    allow_headers=["*"],
)

predictor = SentimentPredictor()


class PredictRequest(BaseModel):
    text: str


@app.get("/health")
def health_check() -> dict:
    """Check if the API Server is running."""
    return {"status": "API Server is running."}


@app.post("/predict")
def predict_single(payload: PredictRequest) -> dict:
    """Predict sentiment and return processing trace for one text."""
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Input text must not be empty.")
    return predictor.predict_one(text)


@app.post("/predict-batch")
async def predict_batch(file: UploadFile = File(...)) -> dict:
    """Predict sentiment for all rows in an uploaded CSV file."""
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Please upload a valid .csv file.")

    content = await file.read()
    try:
        df = pd.read_csv(io.BytesIO(content))
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to read CSV: {exc}") from exc

    if df.empty:
        raise HTTPException(status_code=400, detail="Uploaded CSV file is empty.")

    # Use common text column names if present; otherwise fall back to the first column.
    text_col = next(
        (col for col in ("text", "comment", "sentence", "review") if col in df.columns),
        df.columns[0],
    )
    texts = [str(t).strip() for t in df[text_col].dropna() if str(t).strip()]
    if not texts:
        raise HTTPException(status_code=400, detail="No valid text rows found in CSV.")

    return predictor.predict_batch(texts)
