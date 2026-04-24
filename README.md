# QuantFolio Intelligence

An AI-powered portfolio management platform that combines quantitative analysis, multi-source market data, and local LLM integration to help investors build, analyze, and optimize investment portfolios.

---

## Features

- **AI Investor Profiling** — 5-step questionnaire to determine risk tolerance, horizon, and goals, with AI-generated portfolio suggestions
- **Portfolio Scanner** — Upload a screenshot of any brokerage statement; a local vision model (Gemma 3) extracts the positions via OCR
- **Quantitative Backtesting** — Equity curve, total return, Sharpe ratio, and max drawdown for any portfolio
- **Risk Analytics** — Stress tests, VaR, and Sharpe/Beta/VIX widgets
- **Monte Carlo Simulation** — Probabilistic outcome modeling over a user-defined horizon
- **Goal-Based Modeling** — Build portfolios around specific financial objectives
- **Lazy & Replicative Portfolios** — Pre-built templates and fund-replication engine
- **Dynamic Management** — Rebalancing recommendations based on current weights vs. targets
- **Market Vision** — Market sentiment tracking and AI insights
- **Interactive Brokers Integration** — Live price feed and paper-trading order execution

---

## Tech Stack

### Frontend
| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript) |
| UI | React 19, Tailwind CSS, Lucide React |
| Charts | ApexCharts (react-apexcharts) |
| Database client | Supabase JS SDK |

### Backend
| Layer | Technology |
|---|---|
| Framework | FastAPI (Python) |
| Server | Uvicorn |
| Data | yfinance · Alpha Vantage · Interactive Brokers (ib_insync) |
| AI / OCR | Ollama (local) — gemma3:12b |
| Database | Supabase (PostgreSQL + RLS) |
| Analytics | pandas, custom BacktestEngine |

---

## Architecture

```
┌─────────────────────────────────┐
│         Next.js Frontend        │
│  Dashboard · Builder · Scanner  │
│  Monte Carlo · Risk · Backtest  │
└────────────┬────────────────────┘
             │ REST (localhost:8000)
┌────────────▼────────────────────┐
│         FastAPI Backend         │
│  /backtest  /scanner  /profile  │
│  /data/sync  /agent             │
└──┬──────────┬──────────┬────────┘
   │          │          │
   ▼          ▼          ▼
Supabase   Ollama    Market Data
(DB/Auth)  (local    IBKR → AlphaVantage
            LLM)     → Yahoo Finance
```

**Market data priority:** Interactive Brokers → Alpha Vantage → Yahoo Finance

---

## Project Structure

```
Portfolio Manager/
├── quantfolio_backend/
│   ├── main.py                  # FastAPI app & API routes
│   ├── requirements.txt
│   ├── schema.sql               # Supabase DB schema
│   ├── agents/
│   │   └── prompts.md           # LLM system prompts
│   ├── analytics/
│   │   └── engine.py            # BacktestEngine
│   ├── api/
│   │   └── models.py            # Pydantic schemas
│   ├── core/
│   │   ├── data_fetcher.py      # Alpha Vantage integration
│   │   ├── ib_layer.py          # Interactive Brokers layer
│   │   └── ollama_connector.py  # Local LLM (OCR / insights)
│   └── data/
│       ├── market_data_service.py
│       └── supabase_client.py
└── quantfolio_frontend/
    ├── src/
    │   ├── app/                 # Next.js App Router
    │   └── components/          # Feature components
    │       ├── Dashboard.tsx
    │       ├── InvestorProfile.tsx
    │       ├── PortfolioBuilder.tsx
    │       ├── PortfolioScanner.tsx
    │       ├── RiskAnalytics.tsx
    │       ├── MonteCarloSimulation.tsx
    │       ├── GoalModeler.tsx
    │       ├── LazyPortfolios.tsx
    │       ├── ReplicativePortfolios.tsx
    │       ├── PortfolioComparator.tsx
    │       ├── MarketVision.tsx
    │       └── DynamicManagement.tsx
    └── package.json
```

---

## Prerequisites

- Node.js 18+
- Python 3.10+
- [Ollama](https://ollama.com) with `gemma3:12b` pulled (`ollama pull gemma3:12b`)
- A [Supabase](https://supabase.com) project (free tier works)
- (Optional) Interactive Brokers TWS running on port 7497
- (Optional) Alpha Vantage API key

---

## Setup

### 1. Supabase

Run `quantfolio_backend/schema.sql` in your Supabase SQL editor to create all tables and RLS policies.

### 2. Backend

```bash
cd quantfolio_backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create `.env`:

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
ALPHA_VANTAGE_API_KEY=<your-key>
OLLAMA_BASE_URL=http://localhost:11434
IBKR_PORT=7497
```

Start the server:

```bash
uvicorn main:app --reload
```

API available at `http://localhost:8000` — docs at `http://localhost:8000/docs`.

### 3. Frontend

```bash
cd quantfolio_frontend
npm install
```

Create `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

Start the dev server:

```bash
npm run dev
```

App available at `http://localhost:3001`.

---

## API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Health check |
| `POST` | `/api/v1/data/sync` | Sync market data to Supabase |
| `POST` | `/api/v1/backtest` | Run portfolio backtest |
| `POST` | `/api/v1/scanner/upload` | OCR extraction from brokerage screenshot |
| `POST` | `/api/v1/agent/profile-suggestion` | AI-generated portfolio suggestion |

---

## Database Schema

| Table | Purpose |
|---|---|
| `assets` | Ticker metadata (name, sector, asset type) |
| `historical_prices` | OHLCV data per ticker |
| `portfolios` | User portfolios with creation method |
| `portfolio_items` | Asset weights within a portfolio |
| `backtests` | Backtest results + equity curve (JSONB) |
| `market_sentiment` | Sentiment score per ticker (−1 to 1) |
| `ai_suggestions` | AI-generated rebalancing/replacement suggestions |

All tables are protected by Row-Level Security (RLS).
