import os
import base64
import pandas as pd
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

from core.ollama_connector import OllamaConnector
from analytics.engine import BacktestEngine
from data.market_data_service import MarketDataService
from data.supabase_client import get_supabase, save_portfolio, get_portfolios, save_backtest

load_dotenv()

app = FastAPI(title="Quantfolio Intelligence API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Request / Response models ────────────────────────────────────────────────

class PortfolioItem(BaseModel):
    ticker: str
    weight: float

class BacktestRequest(BaseModel):
    items: List[PortfolioItem]
    initial_capital: float = 100000
    days: int = 252

class SavePortfolioRequest(BaseModel):
    name: str
    items: List[PortfolioItem]
    method: str = "MANUAL"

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

class OCRPosition(BaseModel):
    ticker: str
    weight: float

class OCRResponse(BaseModel):
    positions: List[OCRPosition]
    confidence: float


# ── Helpers ──────────────────────────────────────────────────────────────────

def _build_prices_df(tickers_weights: List[Dict], days: int):
    """
    Fetches historical close prices for each ticker and returns
    (DataFrame[date x ticker], weights_dict, failed_tickers).
    Weights are renormalised if some tickers fail.
    """
    service = MarketDataService()
    raw: Dict[str, Dict] = {}
    failed: List[str] = []

    for item in tickers_weights:
        ticker = item["ticker"].upper()
        hist = service.get_historical_prices(ticker, days)
        if not hist:
            failed.append(ticker)
            continue
        raw[ticker] = {r["date"]: r["close"] for r in hist}

    if not raw:
        return None, {}, failed

    df = pd.DataFrame(raw)
    df.index = pd.to_datetime(df.index)
    df = df.sort_index().dropna(how="all").ffill()

    weights = {
        item["ticker"].upper(): item["weight"] / 100
        for item in tickers_weights
        if item["ticker"].upper() in df.columns
    }
    total_w = sum(weights.values())
    if total_w > 0:
        weights = {t: w / total_w for t, w in weights.items()}

    return df, weights, failed


# ── Endpoints ────────────────────────────────────────────────────────────────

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
            db.table("assets").upsert({
                "ticker": ticker,
                "name": f"{ticker} Asset",
                "asset_type": "STOCK",
            }).execute()

            hist = service.get_historical_prices(ticker, req.days)
            if not hist:
                results["failed"].append(ticker)
                continue

            for record in hist:
                record["ticker"] = ticker
                record["date"] = str(record["date"])

            db.table("historical_prices").upsert(hist).execute()
            results["success"].append(ticker)

        except Exception as e:
            results["failed"].append(f"{ticker}: {str(e)}")

    return results


@app.post("/api/v1/backtest")
def run_backtest(req: BacktestRequest):
    items = [{"ticker": i.ticker, "weight": i.weight} for i in req.items]
    df, weights, failed = _build_prices_df(items, req.days)

    if df is None:
        raise HTTPException(
            status_code=422,
            detail=f"Could not fetch price data for any ticker: {failed}",
        )

    engine = BacktestEngine(initial_capital=req.initial_capital)
    results = engine.run(df, weights)
    results["failed_tickers"] = failed
    return results


@app.post("/api/v1/portfolios")
def create_portfolio(req: SavePortfolioRequest):
    items = [{"ticker": i.ticker.upper(), "weight": i.weight} for i in req.items]
    portfolio_id = save_portfolio(req.name, items, req.method)
    return {"id": portfolio_id, "name": req.name}


@app.get("/api/v1/portfolios")
def list_portfolios():
    return get_portfolios()


@app.post("/api/v1/portfolios/{portfolio_id}/backtest")
def backtest_saved_portfolio(portfolio_id: str, initial_capital: float = 100000, days: int = 252):
    db = get_supabase()
    items_res = db.table("portfolio_items") \
        .select("ticker, weight") \
        .eq("portfolio_id", portfolio_id) \
        .execute()

    if not items_res.data:
        raise HTTPException(status_code=404, detail="Portfolio not found or has no items")

    df, weights, failed = _build_prices_df(items_res.data, days)

    if df is None:
        raise HTTPException(
            status_code=422,
            detail=f"Could not fetch price data: {failed}",
        )

    engine = BacktestEngine(initial_capital=initial_capital)
    results = engine.run(df, weights)
    results["failed_tickers"] = failed

    save_backtest(portfolio_id, results, initial_capital)
    return results


@app.post("/api/v1/scanner/upload", response_model=OCRResponse)
async def upload_scanner(files: List[UploadFile] = File(...)):
    images_base64 = []
    for file in files:
        contents = await file.read()
        images_base64.append(base64.b64encode(contents).decode("utf-8"))

    connector = OllamaConnector()
    try:
        prompt = (
            "Analyze these portfolio screenshots. Extract all unique assets and their "
            "percentage weights across all images. Combine them into a single list of "
            "{ticker, weight}. Do NOT output duplicates."
        )
        result = connector.generate_structured(prompt, OCRResponse, images=images_base64)
        return result
    except Exception as e:
        print(f"Ollama OCR Error: {e}")
        return OCRResponse(positions=[], confidence=0.0)


@app.post("/api/v1/agent/profile-suggestion", response_model=ProfileSuggestion)
def profile_suggestion(req: ProfileRequest):
    # This would call an LLM with the defined system prompts (Phase 2)
    recommendation = (
        f"Basado en tu objetivo de '{req.purpose}' con un horizonte de '{req.horizon}' "
        f"y tolerancia '{req.risk}', hemos diseñado una propuesta equilibrada."
    )

    if "Agresivo" in req.risk:
        portfolio = [
            {"ticker": "NVDA", "weight": 30, "rationale": "Liderazgo en IA y alto crecimiento"},
            {"ticker": "TSLA", "weight": 20, "rationale": "Exposición a disrupción"},
            {"ticker": "BTC", "weight": 10, "rationale": "Activo digital escaso"},
            {"ticker": "QQQ",  "weight": 40, "rationale": "Indexado tecnológico"},
        ]
    else:
        portfolio = [
            {"ticker": "VTI",  "weight": 50, "rationale": "Mercado Total EE.UU."},
            {"ticker": "VXUS", "weight": 20, "rationale": "Diversificación Internacional"},
            {"ticker": "BND",  "weight": 30, "rationale": "Renta fija para estabilidad"},
        ]

    return ProfileSuggestion(recommendation=recommendation, portfolio=portfolio)
