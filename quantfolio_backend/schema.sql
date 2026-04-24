-- Quantfolio Supabase Schema

-- 1. Assets Table (Metadata for tracked tickers)
CREATE TABLE IF NOT EXISTS assets (
    ticker TEXT PRIMARY KEY,
    name TEXT,
    sector TEXT,
    asset_type TEXT, -- 'STOCK', 'ETF'
    last_updated TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Historical Data (OHLCV)
CREATE TABLE IF NOT EXISTS historical_prices (
    id BIGSERIAL PRIMARY KEY,
    ticker TEXT REFERENCES assets(ticker) ON DELETE CASCADE,
    date DATE NOT NULL,
    open NUMERIC,
    high NUMERIC,
    low NUMERIC,
    close NUMERIC,
    volume BIGINT,
    UNIQUE(ticker, date)
);

-- 3. Portfolios
CREATE TABLE IF NOT EXISTS portfolios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    name TEXT NOT NULL,
    description TEXT,
    is_dynamic BOOLEAN DEFAULT FALSE,
    creation_method TEXT, -- 'AI_PROFILE', 'REPLICATIVE', 'LAZY', 'QUANT', 'DYNAMIC', 'MANUAL'
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Portfolio Items (Assets and weights)
CREATE TABLE IF NOT EXISTS portfolio_items (
    id BIGSERIAL PRIMARY KEY,
    portfolio_id UUID REFERENCES portfolios(id) ON DELETE CASCADE,
    ticker TEXT REFERENCES assets(ticker),
    weight NUMERIC NOT NULL, -- percentage weight
    UNIQUE(portfolio_id, ticker)
);

-- 5. Backtest Results
CREATE TABLE IF NOT EXISTS backtests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID REFERENCES portfolios(id) ON DELETE CASCADE,
    start_date DATE,
    end_date DATE,
    initial_investment NUMERIC,
    sharpe_ratio NUMERIC,
    sortino_ratio NUMERIC,
    max_drawdown NUMERIC,
    annual_return NUMERIC,
    equity_curve JSONB, -- list of {date, value}
    metrics JSONB, -- additional stats like VaR, etc.
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Market Sentiment
CREATE TABLE IF NOT EXISTS market_sentiment (
    id BIGSERIAL PRIMARY KEY,
    ticker TEXT REFERENCES assets(ticker),
    sentiment_score NUMERIC, -- -1 to 1
    sentiment_label TEXT, -- 'BULLISH', 'NEUTRAL', 'BEARISH'
    source TEXT,
    summary TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. AI Suggestions & Proposals
CREATE TABLE IF NOT EXISTS ai_suggestions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    portfolio_id UUID REFERENCES portfolios(id),
    suggestion_type TEXT, -- 'REPLACE_ASSET', 'REBALANCE', 'NEW_PORTFOLIO'
    details JSONB,
    rationale TEXT,
    status TEXT DEFAULT 'PENDING', -- 'PENDING', 'ACCEPTED', 'REJECTED'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE historical_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE backtests ENABLE ROW LEVEL SECURITY;
ALTER TABLE market_sentiment ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_suggestions ENABLE ROW LEVEL SECURITY;

-- Simple policies for authenticated users
CREATE POLICY "Public Read Assets" ON assets FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public Read Prices" ON historical_prices FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users Manage Portfolios" ON portfolios FOR ALL TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users Manage Portfolio Items" ON portfolio_items FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM portfolios WHERE id = portfolio_items.portfolio_id AND user_id = auth.uid())
);
CREATE POLICY "Users Manage Backtests" ON backtests FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM portfolios WHERE id = backtests.portfolio_id AND user_id = auth.uid())
);
CREATE POLICY "Public Read Sentiment" ON market_sentiment FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users Manage Suggestions" ON ai_suggestions FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM portfolios WHERE id = ai_suggestions.portfolio_id AND user_id = auth.uid())
);
