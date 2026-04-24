import os
import requests
import pandas as pd
from typing import Optional, Dict

class DataFetcher:
    """
    Handles data ingestion from Alpha Vantage, Yahoo Finance, and IBKR.
    """
    def __init__(self):
        self.av_key = os.getenv("ALPHA_VANTAGE_API_KEY")

    def get_historical_data(self, ticker: str, source: str = "alpha_vantage") -> Optional[pd.DataFrame]:
        if source == "alpha_vantage":
            return self._fetch_alpha_vantage(ticker)
        # Placeholder for other sources
        return None

    def _fetch_alpha_vantage(self, ticker: str) -> Optional[pd.DataFrame]:
        if not self.av_key:
            return None
        url = f"https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol={ticker}&apikey={self.av_key}&outputsize=full"
        r = requests.get(url)
        data = r.json()
        if "Time Series (Daily)" in data:
            df = pd.DataFrame.from_dict(data["Time Series (Daily)"], orient='index')
            df.columns = ['open', 'high', 'low', 'close', 'volume']
            df.index = pd.to_datetime(df.index)
            return df
        return None
