import os
import base64
import pandas as pd
import yfinance as yf
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
from dotenv import load_dotenv

from core.ollama_connector import OllamaConnector
from analytics.engine import BacktestEngine, RiskEngine, MonteCarloEngine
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

class PortfolioAllocationItem(BaseModel):
    ticker: str
    weight: int
    rationale: str

class ProfileSuggestion(BaseModel):
    recommendation: str
    portfolio: List[PortfolioAllocationItem]

class CompareRequest(BaseModel):
    portfolio_id_a: str
    portfolio_id_b: str
    initial_capital: float = 100_000
    days: int = 252

class ReplicateRequest(BaseModel):
    sector: str
    n_assets: int = 10
    weighting: str = "market_cap"  # equal | market_cap | hist_return | inv_vol

class MonteCarloRequest(BaseModel):
    items: List[PortfolioItem]
    initial_capital: float = 100_000
    horizon_years: float = 5.0
    n_simulations: int = 1_000
    target_capital: Optional[float] = None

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


@app.post("/api/v1/risk")
def run_risk_analysis(req: BacktestRequest):
    items = [{"ticker": i.ticker, "weight": i.weight} for i in req.items]
    # 5 years to maximise coverage of historical stress events
    df, weights, failed = _build_prices_df(items, days=252 * 5)

    if df is None:
        raise HTTPException(status_code=422, detail=f"No price data: {failed}")

    result = RiskEngine().analyze(df, weights)
    result["failed_tickers"] = failed
    return result


@app.post("/api/v1/montecarlo")
def run_monte_carlo(req: MonteCarloRequest):
    items = [{"ticker": i.ticker, "weight": i.weight} for i in req.items]
    # 3 years to estimate μ and σ
    df, weights, failed = _build_prices_df(items, days=252 * 3)

    if df is None:
        raise HTTPException(status_code=422, detail=f"No price data: {failed}")

    result = MonteCarloEngine().simulate(
        df,
        weights,
        initial_capital=req.initial_capital,
        horizon_years=req.horizon_years,
        n_simulations=req.n_simulations,
        target_capital=req.target_capital,
    )
    result["failed_tickers"] = failed
    return result


@app.post("/api/v1/compare")
def compare_portfolios(req: CompareRequest):
    db = get_supabase()

    def _backtest_portfolio(pid: str):
        items = db.table("portfolio_items").select("ticker, weight").eq("portfolio_id", pid).execute().data
        meta  = db.table("portfolios").select("name").eq("id", pid).execute()
        name  = meta.data[0]["name"] if meta.data else pid
        if not items:
            return None, name
        df, weights, failed = _build_prices_df(items, req.days)
        if df is None:
            return None, name
        result = BacktestEngine(initial_capital=req.initial_capital).run(df, weights)
        result["name"] = name
        result["failed_tickers"] = failed
        # individual ticker 1-year returns for swap suggestion
        result["ticker_returns"] = {
            col: round(float((df[col].dropna().iloc[-1] / df[col].dropna().iloc[0]) - 1), 4)
            for col in df.columns if len(df[col].dropna()) > 1
        }
        return result, name

    r_a, _ = _backtest_portfolio(req.portfolio_id_a)
    r_b, _ = _backtest_portfolio(req.portfolio_id_b)

    if not r_a or not r_b:
        raise HTTPException(status_code=422, detail="No se pudo computar el backtest de uno o ambos portfolios")

    winner = "a" if r_a["sharpe_ratio"] >= r_b["sharpe_ratio"] else "b"
    w, l   = (r_a, r_b) if winner == "a" else (r_b, r_a)

    reason = (
        f"{w['name']} supera a {l['name']} con Sharpe {w['sharpe_ratio']:.2f} "
        f"vs {l['sharpe_ratio']:.2f} y drawdown máximo de {w['max_drawdown']*100:.1f}% "
        f"vs {l['max_drawdown']*100:.1f}%."
    )

    # Swap: worst ticker in loser → best ticker in winner
    loser_rets  = l.get("ticker_returns", {})
    winner_rets = w.get("ticker_returns", {})
    swap = None
    if loser_rets and winner_rets:
        sell = min(loser_rets, key=lambda t: loser_rets[t])
        buy  = max(winner_rets, key=lambda t: winner_rets[t])
        if sell != buy:
            swap = {
                "out": sell,
                "in": buy,
                "reason": (
                    f"{sell} fue el activo de menor rendimiento en el portfolio perdedor "
                    f"({loser_rets[sell]*100:.1f}% en el período). {buy} fue el mejor en el "
                    f"portfolio ganador ({winner_rets[buy]*100:.1f}%)."
                ),
            }

    for r in (r_a, r_b):
        r.pop("ticker_returns", None)
        r.pop("daily_returns", None)

    return {
        "portfolio_a": r_a,
        "portfolio_b": r_b,
        "winner": winner,
        "winner_reason": reason,
        "swap_suggestion": swap,
    }


@app.get("/api/v1/portfolios/{portfolio_id}/drift")
def portfolio_drift(portfolio_id: str, total_value: float = 100_000, lookback_days: int = 252):
    db = get_supabase()
    items = db.table("portfolio_items").select("ticker, weight").eq("portfolio_id", portfolio_id).execute().data
    if not items:
        raise HTTPException(status_code=404, detail="Portfolio not found")

    service = MarketDataService()
    positions = []

    for item in items:
        ticker = item["ticker"]
        target_w = float(item["weight"])
        hist = service.get_historical_prices(ticker, lookback_days)
        if not hist or len(hist) < 2:
            continue
        p0, p1 = float(hist[0]["close"]), float(hist[-1]["close"])
        growth = p1 / p0 if p0 > 0 else 1.0
        init_val = total_value * target_w / 100
        positions.append({
            "ticker": ticker,
            "target_weight": round(target_w, 2),
            "price_current": round(p1, 2),
            "initial_value": round(init_val, 2),
            "current_value": round(init_val * growth, 2),
            "growth_pct": round((growth - 1) * 100, 2),
        })

    total_now = sum(p["current_value"] for p in positions) or 1.0
    orders = []
    for p in positions:
        p["current_weight"] = round(p["current_value"] / total_now * 100, 2)
        p["drift"] = round(p["current_weight"] - p["target_weight"], 2)
        if abs(p["drift"]) > 3.0:
            orders.append({
                "ticker": p["ticker"],
                "action": "SELL" if p["drift"] > 0 else "BUY",
                "amount_pct": round(abs(p["drift"]), 2),
                "amount_usd": round(abs(total_now * p["drift"] / 100), 2),
            })

    return {
        "positions": positions,
        "rebalancing_orders": orders,
        "total_drift": round(sum(abs(p["drift"]) for p in positions) / 2, 2),
        "total_current_value": round(total_now, 2),
    }


_SECTOR_ETF = {
    "Tecnología": "QQQ",
    "Salud": "XLV",
    "Finanzas": "XLF",
    "Consumo": "XLY",
    "Energía": "XLE",
    "Industrial": "XLI",
    "Real Estate": "IYR",
}


def _etf_holdings(etf: str, n: int) -> list:
    t = yf.Ticker(etf)
    # Try newer API
    try:
        df = t.get_holdings()
        if df is not None and not df.empty:
            rows = df.head(n)
            sym_col = next((c for c in rows.columns if "symbol" in c.lower()), None)
            wt_col  = next((c for c in rows.columns if "percent" in c.lower()), None)
            if sym_col:
                return [{"ticker": str(r[sym_col]), "etf_weight": float(r[wt_col] * 100 if wt_col else 0)} for _, r in rows.iterrows()]
    except Exception:
        pass
    # Fallback: funds_data
    try:
        th = t.funds_data.top_holdings.head(n).reset_index()
        sym_col = next((c for c in th.columns if "symbol" in c.lower()), None)
        wt_col  = next((c for c in th.columns if "percent" in c.lower()), None)
        if sym_col:
            return [{"ticker": str(r[sym_col]), "etf_weight": float(r[wt_col] * 100 if wt_col else 0)} for _, r in th.iterrows()]
    except Exception:
        pass
    return []


@app.post("/api/v1/replicate")
def replicate_portfolio(req: ReplicateRequest):
    etf = _SECTOR_ETF.get(req.sector, "QQQ")
    holdings = _etf_holdings(etf, req.n_assets)
    if not holdings:
        raise HTTPException(status_code=422, detail=f"No se pudieron obtener holdings de {etf}")

    tickers = [h["ticker"] for h in holdings if h["ticker"]]
    base_w  = {h["ticker"]: h["etf_weight"] for h in holdings}
    service = MarketDataService()

    if req.weighting == "equal":
        n = len(tickers)
        weights = {t: round(100 / n, 2) for t in tickers}

    elif req.weighting == "hist_return":
        rets = {}
        for t in tickers:
            hist = service.get_historical_prices(t, 252)
            if hist and len(hist) >= 2:
                rets[t] = max((hist[-1]["close"] / hist[0]["close"]) - 1, 0.001)
        total = sum(rets.values()) or 1
        weights = {t: round(rets.get(t, 0.001) / total * 100, 2) for t in tickers}

    elif req.weighting == "inv_vol":
        vols = {}
        for t in tickers:
            hist = service.get_historical_prices(t, 252)
            if hist and len(hist) > 10:
                prices = pd.Series([h["close"] for h in hist])
                vols[t] = max(float(prices.pct_change().std()), 0.001)
        inv = {t: 1 / v for t, v in vols.items()}
        total = sum(inv.values()) or 1
        weights = {t: round(inv.get(t, 1) / total * 100, 2) for t in tickers}

    else:  # market_cap
        total = sum(base_w.get(t, 1) for t in tickers) or 1
        weights = {t: round(base_w.get(t, 1) / total * 100, 2) for t in tickers}

    assets = []
    for t in tickers:
        price = service.get_current_price(t)
        assets.append({
            "ticker": t,
            "weight": weights.get(t, 0),
            "current_price": round(price, 2) if price else None,
            "institutional_pct": round(base_w.get(t, 0), 1),
        })

    return {
        "assets": assets,
        "etf_source": etf,
        "sector": req.sector,
        "weighting": req.weighting,
        "summary": f"Replicación de {etf} ({req.sector}) — {len(assets)} activos, ponderación: {req.weighting}.",
    }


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


_ADVISOR_SYSTEM_PROMPT = """You are an elite Portfolio Manager and CFA-certified financial advisor.
Build a personalized investment portfolio based on the investor profile provided.
Rules:
- Return 3 to 6 assets using real, tradeable tickers (ETFs preferred, individual stocks allowed).
- Weights must be integers and sum exactly to 100.
- Each asset must have a concise rationale (1 sentence).
- Match risk strictly: conservative → bonds/dividend ETFs; aggressive → growth stocks/sector ETFs.
- Return ONLY valid JSON matching the schema. No markdown, no explanations outside the JSON."""

def _profile_fallback(req: ProfileRequest) -> ProfileSuggestion:
    recommendation = (
        f"Basado en tu objetivo de '{req.purpose}' con horizonte '{req.horizon}' "
        f"y tolerancia '{req.risk}', hemos diseñado una propuesta equilibrada."
    )
    if "Agresivo" in req.risk or "50%" in req.risk:
        portfolio = [
            PortfolioAllocationItem(ticker="NVDA", weight=25, rationale="Liderazgo en IA y semiconductores de alto crecimiento"),
            PortfolioAllocationItem(ticker="QQQ",  weight=35, rationale="Exposición diversificada al Nasdaq 100"),
            PortfolioAllocationItem(ticker="TSLA", weight=15, rationale="Disrupción en energía y movilidad"),
            PortfolioAllocationItem(ticker="BTC-USD", weight=10, rationale="Activo digital con oferta fija como cobertura"),
            PortfolioAllocationItem(ticker="SMH",  weight=15, rationale="ETF de semiconductores para capturar ciclo de IA"),
        ]
    else:
        portfolio = [
            PortfolioAllocationItem(ticker="VTI",  weight=45, rationale="Exposición total al mercado de EE.UU."),
            PortfolioAllocationItem(ticker="VXUS", weight=20, rationale="Diversificación internacional en mercados desarrollados"),
            PortfolioAllocationItem(ticker="BND",  weight=25, rationale="Renta fija de grado de inversión para estabilidad"),
            PortfolioAllocationItem(ticker="GLD",  weight=10, rationale="Cobertura ante inflación y eventos de cola"),
        ]
    return ProfileSuggestion(recommendation=recommendation, portfolio=portfolio)


@app.post("/api/v1/agent/profile-suggestion", response_model=ProfileSuggestion)
def profile_suggestion(req: ProfileRequest):
    prompt = (
        f"Build an investment portfolio for this investor:\n"
        f"- Purpose: {req.purpose}\n"
        f"- Time horizon: {req.horizon}\n"
        f"- Risk tolerance: {req.risk}\n"
        f"- Geographic preference: {req.geo}\n"
        f"- Initial capital: {req.capital}\n\n"
        f"Return a short recommendation (1-2 sentences) and a portfolio list. "
        f"Weights must sum to 100."
    )
    try:
        connector = OllamaConnector()
        return connector.generate_structured(
            prompt,
            ProfileSuggestion,
            system_prompt=_ADVISOR_SYSTEM_PROMPT,
            temperature=0.3,
        )
    except Exception as e:
        print(f"Ollama profile suggestion failed, using fallback: {e}")
        return _profile_fallback(req)


# ── Market Vision (sector sentiment + macro) ──────────────────────────────────

_SENTIMENT_SECTORS = {
    "Tecnología": "XLK",
    "Semiconductores": "SMH",
    "Energía": "XLE",
    "Salud": "XLV",
    "Finanzas": "XLF",
    "Consumo": "XLY",
    "Industrial": "XLI",
    "Real Estate": "IYR",
}


class MacroNarrative(BaseModel):
    macro_summary: str
    top_trends: List[str]


_MACRO_SYSTEM_PROMPT = """You are the Chief Investment Officer of a quantitative asset manager.
Given current sector momentum and macro indicators, write a concise market read.
Rules:
- macro_summary: 2-3 sentences in Spanish describing the current market regime and what is driving it.
- top_trends: exactly 3 short emerging investment themes in Spanish (max 6 words each).
- Be specific and grounded in the data provided. Return ONLY valid JSON matching the schema."""


def _index_last_close(symbol: str) -> Optional[float]:
    """Fetch the latest close of an index/ticker directly via yfinance."""
    try:
        hist = yf.Ticker(symbol).history(period="5d")
        if not hist.empty:
            return float(hist["Close"].iloc[-1])
    except Exception as e:
        print(f"Index fetch failed for {symbol}: {e}")
    return None


def _sentiment_label(s: float) -> str:
    if s >= 0.6:
        return "Strong Bullish"
    if s >= 0.2:
        return "Bullish"
    if s > -0.2:
        return "Neutral"
    if s > -0.6:
        return "Bearish"
    return "Strong Bearish"


def _macro_fallback(sectors: list, score: float, vix: Optional[float]) -> MacroNarrative:
    top = max(sectors, key=lambda s: s["sentiment"]) if sectors else None
    bottom = min(sectors, key=lambda s: s["sentiment"]) if sectors else None
    regime = "expansión" if score > 0.2 else "contracción" if score < -0.2 else "lateral / mixto"
    vix_txt = (
        f"con una volatilidad implícita {'baja' if vix and vix < 18 else 'elevada' if vix and vix > 25 else 'moderada'}"
        f" (VIX {vix:.1f})" if vix else "con volatilidad moderada"
    )
    summary = (
        f"El mercado se encuentra en un régimen {regime} {vix_txt}. "
        f"{top['name']} lidera el momentum sectorial ({top['change']:+.1f}% en 1 mes), "
        f"mientras que {bottom['name']} muestra la mayor debilidad ({bottom['change']:+.1f}%)."
        if top and bottom else
        f"El mercado se encuentra en un régimen {regime} {vix_txt}."
    )
    return MacroNarrative(
        macro_summary=summary,
        top_trends=[
            "Infraestructura de IA y datacenters",
            "Rotación hacia sectores defensivos" if score < 0 else "Apetito por riesgo en crecimiento",
            "Sensibilidad a tipos de interés",
        ],
    )


@app.get("/api/v1/market/sentiment")
def market_sentiment():
    service = MarketDataService()
    sectors = []

    for name, etf in _SENTIMENT_SECTORS.items():
        hist = service.get_historical_prices(etf, 30)
        if not hist or len(hist) < 2:
            continue
        p0, p1 = float(hist[0]["close"]), float(hist[-1]["close"])
        change = (p1 / p0 - 1) * 100 if p0 > 0 else 0.0
        sentiment = max(-1.0, min(1.0, change / 5.0))
        sectors.append({
            "name": name,
            "etf": etf,
            "change": round(change, 2),
            "sentiment": round(sentiment, 2),
            "label": _sentiment_label(sentiment),
        })

    score = round(sum(s["sentiment"] for s in sectors) / len(sectors), 2) if sectors else 0.0

    # Macro indicators
    vix = _index_last_close("^VIX")
    tnx = _index_last_close("^TNX")
    if tnx and tnx > 20:  # ^TNX is sometimes scaled x10
        tnx = tnx / 10
    fear_greed = round(max(5, min(95, 100 - vix * 2.5))) if vix else None

    indicators = []
    if fear_greed is not None:
        fg_label = "Codicia" if fear_greed >= 55 else "Miedo" if fear_greed <= 45 else "Neutral"
        indicators.append({"label": "Fear & Greed", "value": f"{fear_greed} ({fg_label})"})
    if vix is not None:
        vix_label = "Baja" if vix < 18 else "Alta" if vix > 25 else "Media"
        indicators.append({"label": "Volatilidad VIX", "value": f"{vix:.1f} ({vix_label})"})
    if tnx is not None:
        indicators.append({"label": "Rendimiento 10Y", "value": f"{tnx:.2f}%"})

    # AI macro narrative with deterministic fallback
    try:
        prompt = (
            f"Sector momentum (1-month % change): "
            + ", ".join(f"{s['name']} {s['change']:+.1f}%" for s in sectors) + ". "
            f"Aggregate sentiment score: {score} (range -1 to 1). "
            f"VIX: {vix}. 10Y yield: {tnx}%."
        )
        narrative = OllamaConnector().generate_structured(
            prompt, MacroNarrative, system_prompt=_MACRO_SYSTEM_PROMPT, temperature=0.4
        )
    except Exception as e:
        print(f"Ollama macro narrative failed, using fallback: {e}")
        narrative = _macro_fallback(sectors, score, vix)

    return {
        "sectors": sectors,
        "indicators": indicators,
        "score": score,
        "macro_summary": narrative.macro_summary,
        "top_trends": narrative.top_trends,
    }


@app.get("/api/v1/dashboard")
def get_dashboard():
    db = get_supabase()
    bt_res = db.table("backtests").select("*").order("created_at", desc=True).limit(1).execute()
    latest = bt_res.data[0] if bt_res.data else None

    equity_curve: list = []
    portfolio_value: Optional[float] = None
    portfolio_pnl: Optional[float] = None
    sharpe: Optional[float] = None
    max_drawdown: Optional[float] = None

    if latest:
        equity_curve = latest.get("equity_curve") or []
        sharpe = latest.get("sharpe_ratio")
        max_drawdown = latest.get("max_drawdown")
        if len(equity_curve) >= 2:
            portfolio_value = equity_curve[-1]["value"]
            portfolio_pnl = equity_curve[-1]["value"] - equity_curve[-2]["value"]
        elif len(equity_curve) == 1:
            portfolio_value = equity_curve[-1]["value"]

    news = MarketDataService().get_market_news()

    return {
        "portfolio_value": portfolio_value,
        "portfolio_pnl": portfolio_pnl,
        "equity_curve": equity_curve,
        "sharpe_ratio": sharpe,
        "max_drawdown": max_drawdown,
        "news": news,
    }
