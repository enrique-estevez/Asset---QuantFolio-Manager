import numpy as np
import pandas as pd
from typing import Dict, List, Any, Optional


def _portfolio_returns(
    prices_df: pd.DataFrame, weights: Dict[str, float]
) -> tuple[pd.Series, list]:
    """Shared helper: align tickers, compute weighted daily returns."""
    common = list(set(prices_df.columns) & set(weights.keys()))
    subset = prices_df[common].dropna(how="all").ffill()
    returns = subset.pct_change().dropna()
    w = np.array([weights[t] for t in common])
    port_returns = returns.dot(w)
    return port_returns, common


class BacktestEngine:
    def __init__(self, initial_capital: float = 100_000):
        self.initial_capital = initial_capital

    def run(self, prices_df: pd.DataFrame, weights: Dict[str, float]) -> Dict[str, Any]:
        port_returns, common = _portfolio_returns(prices_df, weights)

        equity = (1 + port_returns).cumprod() * self.initial_capital

        total_return = (equity.iloc[-1] / self.initial_capital) - 1
        sharpe = (
            (port_returns.mean() / port_returns.std()) * (252 ** 0.5)
            if port_returns.std() != 0
            else 0.0
        )

        rolling_max = equity.cummax()
        drawdown = (equity - rolling_max) / rolling_max
        max_dd = drawdown.min()

        equity_curve = [
            {"date": str(idx.date() if hasattr(idx, "date") else idx), "value": round(float(v), 2)}
            for idx, v in equity.items()
        ]

        return {
            "total_return": float(total_return),
            "sharpe_ratio": float(sharpe),
            "max_drawdown": float(max_dd),
            "equity_curve": equity_curve,
            "daily_returns": port_returns.tolist(),
        }


class RiskEngine:
    _STRESS_EVENTS = [
        {"name": "COVID-19 Crash (Feb–Mar 2020)", "start": "2020-02-19", "end": "2020-03-23", "recovery": "~6 meses"},
        {"name": "Bear Market 2022",               "start": "2022-01-03", "end": "2022-10-13", "recovery": "~18 meses"},
        {"name": "Crisis Financiera 2008-09",       "start": "2007-10-09", "end": "2009-03-09", "recovery": "~4 años"},
    ]

    def analyze(self, prices_df: pd.DataFrame, weights: Dict[str, float]) -> Dict[str, Any]:
        port_returns, common = _portfolio_returns(prices_df, weights)

        mu = port_returns.mean()
        sigma = port_returns.std()

        # Parametric VaR and CVaR at 95 % confidence
        var_95 = -(mu - 1.645 * sigma) * 100
        threshold = np.percentile(port_returns, 5)
        es_95 = -port_returns[port_returns <= threshold].mean() * 100

        # Per-asset correlation matrix
        subset = prices_df[common].dropna(how="all").ffill()
        asset_returns = subset.pct_change().dropna()
        corr = asset_returns.corr().round(2)

        # Drawdown series (percentage)
        equity = (1 + port_returns).cumprod()
        rolling_max = equity.cummax()
        dd_series = ((equity - rolling_max) / rolling_max * 100).round(2).tolist()

        # Historical stress events
        historical_events: List[Dict[str, str]] = []
        for ev in self._STRESS_EVENTS:
            try:
                window = port_returns.loc[ev["start"]: ev["end"]]
                if len(window) < 5:
                    continue
                total_ret = float((1 + window).prod() - 1)
                historical_events.append({
                    "name": ev["name"],
                    "impact": f"{total_ret * 100:.1f}%",
                    "outcome": f"Recuperación histórica: {ev['recovery']}",
                })
            except Exception:
                pass

        return {
            "var": round(float(var_95), 2),
            "expectedShortfall": round(float(es_95), 2),
            "correlationMatrix": corr.values.tolist(),
            "tickers": common,
            "drawdownSeries": [{"name": "Drawdown %", "data": dd_series}],
            "historicalEvents": historical_events,
            "mu_annual": round(float(mu * 252 * 100), 2),
            "sigma_annual": round(float(sigma * (252 ** 0.5) * 100), 2),
        }


class MonteCarloEngine:
    def simulate(
        self,
        prices_df: pd.DataFrame,
        weights: Dict[str, float],
        initial_capital: float = 100_000,
        horizon_years: float = 5.0,
        n_simulations: int = 1_000,
        target_capital: Optional[float] = None,
    ) -> Dict[str, Any]:
        port_returns, _ = _portfolio_returns(prices_df, weights)

        mu = port_returns.mean()
        sigma = port_returns.std()

        n_steps = max(int(252 * horizon_years), 1)
        dt = 1.0 / 252

        # GBM: S(t+1) = S(t) * exp((μ − ½σ²)dt + σ√dt · Z)
        Z = np.random.standard_normal((n_simulations, n_steps))
        step_returns = (mu - 0.5 * sigma ** 2) * dt + sigma * np.sqrt(dt) * Z

        paths = np.empty((n_simulations, n_steps + 1))
        paths[:, 0] = initial_capital
        for t in range(n_steps):
            paths[:, t + 1] = paths[:, t] * np.exp(step_returns[:, t])

        final_values = paths[:, -1]

        # Monthly sample for chart (~21 trading days per month)
        monthly_idx = list(range(0, n_steps + 1, max(1, n_steps // (int(horizon_years * 12) or 1))))
        if monthly_idx[-1] != n_steps:
            monthly_idx.append(n_steps)

        p10 = np.percentile(paths[:, monthly_idx], 10, axis=0)
        p50 = np.percentile(paths[:, monthly_idx], 50, axis=0)
        p90 = np.percentile(paths[:, monthly_idx], 90, axis=0)

        target = target_capital if target_capital else initial_capital * 1.5
        success_prob = float(np.mean(final_values >= target)) * 100
        median_final = float(np.median(final_values))
        expected_cagr = float((median_final / initial_capital) ** (1.0 / horizon_years) - 1) * 100 if horizon_years > 0 else 0.0
        loss_20pct_prob = float(np.mean(paths.min(axis=1) < initial_capital * 0.8)) * 100

        return {
            "percentiles": {
                "p10": [round(v, 2) for v in p10.tolist()],
                "p50": [round(v, 2) for v in p50.tolist()],
                "p90": [round(v, 2) for v in p90.tolist()],
            },
            "stats": {
                "success_prob": round(success_prob, 1),
                "expected_cagr": round(expected_cagr, 1),
                "loss_20pct_prob": round(loss_20pct_prob, 1),
                "median_final": round(median_final, 2),
            },
            "horizon_years": horizon_years,
            "n_simulations": n_simulations,
            "mu_annual": round(float(mu * 252 * 100), 2),
            "sigma_annual": round(float(sigma * (252 ** 0.5) * 100), 2),
            "n_chart_points": len(monthly_idx),
        }
