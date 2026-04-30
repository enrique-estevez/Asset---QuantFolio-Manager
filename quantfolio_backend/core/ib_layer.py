import os
import asyncio
from ib_insync import IB, Stock, MarketOrder, Trade
from typing import List, Dict, Any, Optional
import logging

class IBKRAdvisoryLayer:
    """
    Generic execution layer for IBKR using ib_insync.
    Focuses on 'evaluative' advisory: proposing and optionally executing 
    portfolio setup or rebalancing orders.
    """
    def __init__(self, host: str = '127.0.0.1', port: int = 7497, client_id: int = 1):
        self.ib = IB()
        self.host = host
        self.port = port
        self.client_id = client_id
        self.connected = False

    async def connect(self):
        try:
            await self.ib.connectAsync(self.host, self.port, clientId=self.client_id)
            self.connected = True
            logging.info(f"Connected to IBKR at {self.host}:{self.port}")
        except Exception as e:
            logging.error(f"Failed to connect to IBKR: {e}")
            self.connected = False

    async def propose_portfolio_setup(self, items: List[Dict[str, Any]], total_amount: float) -> List[Dict[str, Any]]:
        """
        Calculates required shares for each ticker based on weights and total amount.
        """
        proposals = []
        if not self.connected:
            await self.connect()
            
        for item in items:
            ticker = item['ticker']
            weight = item['weight'] / 100
            target_value = total_amount * weight
            
            price = None
            if self.connected:
                contract = Stock(ticker, 'SMART', 'USD')
                [ticker_data] = await self.ib.qualifyContractsAsync(contract)
                price_data = await self.ib.reqTickersAsync(ticker_data)
                live = price_data[0].marketPrice()
                price = live if live and live == live else None  # reject NaN

            if not price:
                from data.market_data_service import MarketDataService
                price = MarketDataService().get_current_price(ticker) or 150.0
            
            shares = int(target_value / price)
            proposals.append({
                "ticker": ticker,
                "shares": shares,
                "estimated_price": price,
                "estimated_value": shares * price,
                "action": "BUY"
            })
        return proposals

    async def execute_advisory_orders(self, orders: List[Dict[str, Any]]) -> List[Trade]:
        """
        Executes the proposed orders in the paper trading environment.
        """
        trades = []
        if not self.connected:
            await self.connect()
            
        for order_data in orders:
            contract = Stock(order_data['ticker'], 'SMART', 'USD')
            action = order_data['action']
            quantity = order_data['shares']
            
            if quantity > 0:
                order = MarketOrder(action, quantity)
                trade = self.ib.placeOrder(contract, order)
                trades.append(trade)
                
        return trades

    def disconnect(self):
        if self.connected:
            self.ib.disconnect()
            self.connected = False
