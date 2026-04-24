from fastapi import FastAPI, UploadFile, File
from typing import List, Dict, Any
from pydantic import BaseModel
import base64

from .core.data_fetcher import DataFetcher
from .analytics.engine import BacktestEngine
from .core.ollama_connector import OllamaConnector

# Add to main.py or include as router
class BacktestRequest(BaseModel):
    portfolio_id: str
    tickers: List[str]
    weights: Dict[str, float]
    initial_capital: float = 100000

class OCRResponse(BaseModel):
    positions: List[Dict[str, Any]]
    confidence: float

# This would go into a new file or integrated into main.py
# For now, let's create a routes folder structure properly
