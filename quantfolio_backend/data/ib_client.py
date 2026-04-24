"""
IBConnectionManager for Quantfolio
Singleton for IBKR connections.
"""

import logging
import os
import threading
from ib_insync import IB

logger = logging.getLogger("IBConnectionManager")

_DEFAULT_HOST = "127.0.0.1"
_DEFAULT_PORT = 7497  # Used by Agent_Fund and Quantfolio .env
_DEFAULT_CLIENT_ID = 2  # Different client ID than Agent_Fund to avoid collisions

class IBConnectionManager:
    """Singleton manager for the shared IBKR data connection."""
    
    _ib: IB | None = None
    _lock = threading.Lock()

    @classmethod
    def get_ib(cls) -> IB:
        with cls._lock:
            if cls._ib is not None and cls._ib.isConnected():
                return cls._ib

            if cls._ib is None:
                cls._ib = IB()

            host = os.getenv("IBKR_HOST", _DEFAULT_HOST)
            port = int(os.getenv("IBKR_PORT", str(_DEFAULT_PORT)))
            cid = int(os.getenv("IBKR_CLIENT_ID", str(_DEFAULT_CLIENT_ID)))

            logger.info(f"Connecting to IBKR at {host}:{port} (clientId={cid}) ...")
            try:
                cls._ib.connect(host, port, clientId=cid, timeout=3)
                cls._ib.reqMarketDataType(3) # Delayed data by default
                logger.info("IBConnectionManager: Connected (Delayed Data enabled).")
            except Exception as e:
                logger.warning(f"IBConnectionManager: Failed to connect to IBKR: {e}")
            
            return cls._ib

    @classmethod
    def is_connected(cls) -> bool:
        return cls._ib is not None and cls._ib.isConnected()

    @classmethod
    def disconnect(cls) -> None:
        with cls._lock:
            if cls._ib is not None and cls._ib.isConnected():
                cls._ib.disconnect()
                logger.info("IBConnectionManager: Disconnected.")
            cls._ib = None
