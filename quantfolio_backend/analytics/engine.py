import numpy as np
import pandas as pd
from typing import Dict, List, Any

class BacktestEngine:
    """
    Quantitative engine for backtesting portfolios and calculating risk metrics.
    """
    def __init__(self, initial_capital: float = 100000):
        self.initial_capital = initial_capital

    def run(self, prices_df: pd.DataFrame, weights: Dict[str, float]) -> Dict[str, Any]:
        """
        Calculates the equity curve and key performance indicators.
        Expected prices_df: index=Date, columns=[Ticker1, Ticker2, ...]
        """
        # Align weights and columns
        common_tickers = list(set(prices_df.columns) & set(weights.keys()))
        subset_prices = prices_df[common_tickers]
        
        # Calculate daily returns
        returns = subset_prices.pct_change().dropna()
        
        # Calculate portfolio returns
        port_weights = np.array([weights[t] for t in common_tickers])
        port_returns = returns.dot(port_weights)
        
        # Equity curve
        equity_curve = (1 + port_returns).cumprod() * self.initial_capital
        
        # Metrics
        total_return = (equity_curve.iloc[-1] / self.initial_capital) - 1
        sharpe = (port_returns.mean() / port_returns.std()) * (252**0.5) if port_returns.std() != 0 else 0
        
        # Max Drawdown
        rolling_max = equity_curve.cummax()
        drawdown = (equity_curve - rolling_max) / rolling_max
        max_dd = drawdown.min()
        
        equity_curve_records = [
            {"date": str(idx.date() if hasattr(idx, "date") else idx), "value": round(float(val), 2)}
            for idx, val in equity_curve.items()
        ]

        return {
            "total_return": float(total_return),
            "sharpe_ratio": float(sharpe),
            "max_drawdown": float(max_dd),
            "equity_curve": equity_curve_records,
            "daily_returns": port_returns.tolist()
        }
