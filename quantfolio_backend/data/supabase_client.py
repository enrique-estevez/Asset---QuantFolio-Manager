import os
from datetime import date
from typing import List, Dict, Any
from supabase import create_client, Client


def get_supabase() -> Client:
    url: str = os.environ.get("SUPABASE_URL")
    key: str = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    return create_client(url, key)


def save_portfolio(name: str, items: List[Dict], method: str = "MANUAL") -> str:
    db = get_supabase()

    portfolio_res = db.table("portfolios").insert({
        "name": name,
        "creation_method": method,
    }).execute()
    portfolio_id = portfolio_res.data[0]["id"]

    for item in items:
        db.table("assets").upsert({
            "ticker": item["ticker"],
            "name": item["ticker"],
            "asset_type": "STOCK",
        }).execute()

    db.table("portfolio_items").insert([
        {"portfolio_id": portfolio_id, "ticker": item["ticker"], "weight": item["weight"]}
        for item in items
    ]).execute()

    return portfolio_id


def get_portfolios() -> List[Dict]:
    db = get_supabase()
    res = db.table("portfolios") \
        .select("*, portfolio_items(ticker, weight)") \
        .order("created_at", desc=True) \
        .execute()
    return res.data


def save_backtest(portfolio_id: str, results: Dict, initial_capital: float) -> str:
    db = get_supabase()
    res = db.table("backtests").insert({
        "portfolio_id": portfolio_id,
        "initial_investment": initial_capital,
        "sharpe_ratio": results.get("sharpe_ratio"),
        "max_drawdown": results.get("max_drawdown"),
        "annual_return": results.get("total_return"),
        "equity_curve": results.get("equity_curve"),
        "end_date": str(date.today()),
    }).execute()
    return res.data[0]["id"]
