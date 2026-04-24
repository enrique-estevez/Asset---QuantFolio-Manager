import os
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import base64
from dotenv import load_dotenv

from core.data_fetcher import DataFetcher
from core.ollama_connector import OllamaConnector
from analytics.engine import BacktestEngine
from data.market_data_service import MarketDataService
from data.supabase_client import get_supabase

load_dotenv()

app = FastAPI(title="Quantfolio Intelligence API", version="0.1.0")

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict this to the frontend URL
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared Classes
class PortfolioItem(BaseModel):
    ticker: str
    weight: float

class BacktestRequest(BaseModel):
    items: List[PortfolioItem]
    initial_capital: float = 100000

class ProfileRequest(BaseModel):
    purpose: str
    horizon: str
    risk: str
    geo: str
    capital: str

class ProfileSuggestion(BaseModel):
    recommendation: str
    portfolio: List[Dict[str, Any]]

class SyncRequest(BaseModel):
    tickers: List[str]
    days: int = 30

# OCR Response Schema
class OCRPosition(BaseModel):
    ticker: str
    weight: float

class OCRResponse(BaseModel):
    positions: List[OCRPosition]
    confidence: float

@app.get("/api/v1/health")
def health_check():
    return {"status": "ok", "service": "Quantfolio"}

@app.post("/api/v1/data/sync")
def sync_market_data(req: SyncRequest):
    service = MarketDataService()
    db = get_supabase()
    results = {"success": [], "failed": []}
    
    for ticker in req.tickers:
        try:
            # 1. Upsert Asset Metadata
            db.table('assets').upsert({
                'ticker': ticker,
                'name': f"{ticker} Asset",
                'asset_type': 'STOCK'
            }).execute()
            
            # 2. Fetch Historical Prices
            hist = service.get_historical_prices(ticker, req.days)
            if not hist:
                results["failed"].append(ticker)
                continue
                
            # 3. Format and Upsert Prices to Supabase
            for record in hist:
                record['ticker'] = ticker
                record['date'] = str(record['date'])
                
            db.table('historical_prices').upsert(hist).execute()
            results["success"].append(ticker)
            
        except Exception as e:
            results["failed"].append(f"{ticker}: {str(e)}")
            
    return results

@app.post("/api/v1/backtest")
def run_backtest(req: BacktestRequest):
    fetcher = DataFetcher()
    engine = BacktestEngine(initial_capital=req.initial_capital)
    
    # In a real scenario, we'd fetch prices for all tickers
    # For now, we simulate data if Alpha Vantage key is missing
    prices = {}
    for item in req.items:
        # Simulate some data for the demo
        import numpy as np
        prices[item.ticker] = np.random.normal(100, 5, 100).tolist()
    
    # Convert to DataFrame for engine
    import pandas as pd
    df = pd.DataFrame(prices)
    
    weights = {item.ticker: item.weight / 100 for item in req.items}
    results = engine.run(df, weights)
    
    return results

@app.post("/api/v1/scanner/upload", response_model=OCRResponse)
async def upload_scanner(files: List[UploadFile] = File(...)):
    # Read files and encode to base64 for Ollama
    images_base64 = []
    for file in files:
        contents = await file.read()
        images_base64.append(base64.b64encode(contents).decode('utf-8'))
    
    connector = OllamaConnector()
    try:
        prompt = "Analyze these portfolio screenshots. Extract all unique assets and their percentage weights across all images. Combine them into a single list of {ticker, weight}. Do NOT output duplicates."
        result = connector.generate_structured(prompt, OCRResponse, images=images_base64)
        return result
    except Exception as e:
        print(f"Ollama OCR Error: {e}")
        # Fallback for demo if Ollama is not running/crashes
        return OCRResponse(
            positions=[{"ticker": "DEMO_ERROR_AAPL", "weight": 50}, {"ticker": "DEMO_ERROR_TSLA", "weight": 50}],
            confidence=0.0
        )

@app.post("/api/v1/agent/profile-suggestion", response_model=ProfileSuggestion)
def profile_suggestion(req: ProfileRequest):
    # This would call an LLM (Gemini/GPT) with the defined system prompts
    # Mocking response for now based on user data
    recommendation = f"Basado en tu objetivo de '{req.purpose}' con un horizonte de '{req.horizon}' y tolerancia '{req.risk}', hemos diseñado una propuesta equilibrada."
    
    # Simple logic-based mock
    if "Agresivo" in req.risk:
        portfolio = [
            {"ticker": "NVDA", "weight": 30, "rationale": "Liderazgo en IA y alto crecimiento"},
            {"ticker": "TSLA", "weight": 20, "rationale": "Exposición a disrupción"},
            {"ticker": "BTC", "weight": 10, "rationale": "Activo digital escaso"},
            {"ticker": "QQQ", "weight": 40, "rationale": "Indexado tecnológico"}
        ]
    else:
        portfolio = [
            {"ticker": "VTI", "weight": 50, "rationale": "Mercado Total EE.UU."},
            {"ticker": "VXUS", "weight": 20, "rationale": "Diversificación Internacional"},
            {"ticker": "BND", "weight": 30, "rationale": "Renta fija para estabilidad"}
        ]
        
    return ProfileSuggestion(
        recommendation=recommendation,
        portfolio=portfolio
    )
