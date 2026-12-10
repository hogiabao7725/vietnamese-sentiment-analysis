from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Vietnamese Sentiment Analysis API", 
    description="API for Vietnamese Sentiment Analysis", 
    version="1.0.0"
)

# Allow frontend (React) to call this local API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    """Check if the API Server is running."""
    return {"status": "API Server is running."}