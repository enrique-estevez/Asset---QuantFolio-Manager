import os
import logging
import yfinance as yf
import requests
import pandas as pd
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

from data.ib_client import IBConnectionManager
from ib_insync import Stock, util

logger = logging.getLogger("MarketDataService")

class MarketDataService:
    def __init__(self):
        self.av_api_key = os.getenv("ALPHA_VANTAGE_API_KEY")
        
    def get_current_price(self, ticker: str) -> Optional[float]:
        """
        Fallback logic to get the current price of an asset.
        1. IBKR
        2. AlphaVantage
        3. Yahoo Finance
        """
        price = self._get_price_ib(ticker)
        if price is not None:
            logger.info(f"[{ticker}] Price fetched from IBKR: {price}")
            return price
            
        price = self._get_price_av(ticker)
        if price is not None:
            logger.info(f"[{ticker}] Price fetched from AlphaVantage: {price}")
            return price
            
        price = self._get_price_yf(ticker)
        if price is not None:
            logger.info(f"[{ticker}] Price fetched from Yahoo Finance: {price}")
            return price
            
        logger.error(f"[{ticker}] Could not fetch current price from any provider.")
        return None

    def get_historical_prices(self, ticker: str, days=30) -> List[Dict[str, Any]]:
        """
        Fallback logic to get historical daily prices.
        1. IBKR
        2. AlphaVantage
        3. Yahoo Finance
        """
        data = self._get_hist_ib(ticker, days)
        if data:
            logger.info(f"[{ticker}] Historical data fetched from IBKR ({len(data)} rows)")
            return data
            
        data = self._get_hist_av(ticker, days)
        if data:
            logger.info(f"[{ticker}] Historical data fetched from AlphaVantage ({len(data)} rows)")
            return data
            
        data = self._get_hist_yf(ticker, days)
        if data:
            logger.info(f"[{ticker}] Historical data fetched from Yahoo Finance ({len(data)} rows)")
            return data
            
        logger.error(f"[{ticker}] Could not fetch historical data from any provider.")
        return []

    # --- IBKR Provider ---
    def _get_price_ib(self, ticker: str) -> Optional[float]:
        try:
            ib = IBConnectionManager.get_ib()
            if not IBConnectionManager.is_connected():
                return None
                
            contract = Stock(ticker, 'SMART', 'USD')
            ticker_data = ib.reqMktData(contract, '', True, False)
            ib.sleep(2) # Give it 2 seconds to fetch snapshot
            
            price = ticker_data.last if ticker_data.last == ticker_data.last else ticker_data.close
            if not price or price != price: # Check for NaN
                 price = ticker_data.marketPrice()
            
            if price and price == price: # valid float
                return price
        except Exception as e:
            logger.warning(f"IBKR Error for {ticker}: {e}")
        return None

    def _get_hist_ib(self, ticker: str, days: int) -> List[Dict[str, Any]]:
        try:
            ib = IBConnectionManager.get_ib()
            if not IBConnectionManager.is_connected():
                return []
                
            contract = Stock(ticker, 'SMART', 'USD')
            bars = ib.reqHistoricalData(
                contract,
                endDateTime='',
                durationStr=f'{days} D',
                barSizeSetting='1 day',
                whatToShow='TRADES',
                useRTH=True
            )
            df = util.df(bars)
            if df is not None and not df.empty:
                return df[['date', 'open', 'high', 'low', 'close', 'volume']].to_dict('records')
        except Exception as e:
            logger.warning(f"IBKR Hist Error for {ticker}: {e}")
        return []

    # --- AlphaVantage Provider ---
    def _get_price_av(self, ticker: str) -> Optional[float]:
        if not self.av_api_key or self.av_api_key == "placeholder_av_key":
            return None
        try:
            url = f"https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={ticker}&apikey={self.av_api_key}"
            res = requests.get(url, timeout=5).json()
            if "Global Quote" in res and "05. price" in res["Global Quote"]:
                return float(res["Global Quote"]["05. price"])
        except Exception as e:
            logger.warning(f"AlphaVantage Error for {ticker}: {e}")
        return None

    def _get_hist_av(self, ticker: str, days: int) -> List[Dict[str, Any]]:
        if not self.av_api_key or self.av_api_key == "placeholder_av_key":
            return []
        try:
            url = f"https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol={ticker}&apikey={self.av_api_key}"
            res = requests.get(url, timeout=5).json()
            if "Time Series (Daily)" in res:
                ts = res["Time Series (Daily)"]
                # Convert the dict to a list of records and limit to `days`
                records = []
                for date_str, values in ts.items():
                    records.append({
                        "date": datetime.strptime(date_str, "%Y-%m-%d").date(),
                        "open": float(values["1. open"]),
                        "high": float(values["2. high"]),
                        "low":  float(values["3. low"]),
                        "close": float(values["4. close"]),
                        "volume": int(values["5. volume"])
                    })
                # AV returns sorted descending, take top `days`
                records = sorted(records, key=lambda x: x["date"]) # sort ascending
                return records[-days:]
        except Exception as e:
            logger.warning(f"AlphaVantage Hist Error for {ticker}: {e}")
        return []

    # --- Yahoo Finance Provider ---
    def _get_price_yf(self, ticker: str) -> Optional[float]:
        try:
            ticker_obj = yf.Ticker(ticker)
            # Fast fetch for current price using fast_info or history
            hist = ticker_obj.history(period="1d")
            if not hist.empty:
                return float(hist['Close'].iloc[-1])
        except Exception as e:
            logger.warning(f"YFinance Error for {ticker}: {e}")
        return None

    def get_market_news(self, tickers: List[str] = None, max_items: int = 5) -> List[Dict[str, Any]]:
        """Fetches recent market headlines via yfinance."""
        if tickers is None:
            tickers = ["SPY", "QQQ", "GLD"]
        seen: set = set()
        news: List[Dict[str, Any]] = []
        for ticker in tickers:
            try:
                raw = yf.Ticker(ticker).news or []
                for item in raw:
                    content = item.get("content") or {}
                    title = content.get("title") or item.get("title", "")
                    published = content.get("pubDate") or str(item.get("providerPublishTime", ""))
                    if title and title not in seen:
                        seen.add(title)
                        news.append({"title": title, "published": published})
            except Exception as e:
                logger.warning(f"News fetch error for {ticker}: {e}")
            if len(news) >= max_items:
                break
        return news[:max_items]

    def _get_hist_yf(self, ticker: str, days: int) -> List[Dict[str, Any]]:
        try:
            ticker_obj = yf.Ticker(ticker)
            # Add a buffer for non-trading days
            fetch_period = f"{days + 15}d"
            hist = ticker_obj.history(period=fetch_period)
            if not hist.empty:
                hist = hist.reset_index()
                records = []
                for _, row in hist.iterrows():
                    records.append({
                        "date": row['Date'].date() if hasattr(row['Date'], 'date') else row['Date'],
                        "open": float(row['Open']),
                        "high": float(row['High']),
                        "low":  float(row['Low']),
                        "close": float(row['Close']),
                        "volume": int(row['Volume'])
                    })
                return records[-days:]
        except Exception as e:
            logger.warning(f"YFinance Hist Error for {ticker}: {e}")
        return []
