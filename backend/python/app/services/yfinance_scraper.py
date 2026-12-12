import logging
from datetime import datetime, timezone

import pandas as pd
import yfinance as yf

from app.core.config import settings
from app.services.parquet_writer import write_parquet

logger = logging.getLogger(__name__)


def _price_to_cents(price: float) -> int:
    return int(round(price * 100))


def scrape_ohlcv(tickers: list[str] | None = None, period: str = "1mo") -> str:
    """
    Haalt OHLCV-data op via yfinance en schrijft naar data/raw/market/.
    Prijzen worden opgeslagen in centen (integer) conform projectconventie.
    """
    tickers = tickers or settings.ticker_list
    scraped_at = datetime.now(timezone.utc)
    rows: list[dict] = []

    for ticker in tickers:
        try:
            hist = yf.Ticker(ticker).history(period=period, auto_adjust=True)
            if hist.empty:
                logger.warning("Geen data voor ticker %s", ticker)
                continue

            for ts, row in hist.iterrows():
                rows.append({
                    "ticker": ticker,
                    "time": ts.to_pydatetime().replace(tzinfo=timezone.utc),
                    "open_cents": _price_to_cents(row["Open"]),
                    "high_cents": _price_to_cents(row["High"]),
                    "low_cents": _price_to_cents(row["Low"]),
                    "close_cents": _price_to_cents(row["Close"]),
                    "volume": int(row["Volume"]),
                    "adjusted_close_cents": _price_to_cents(row["Close"]),
                    "scraped_at": scraped_at,
                })
            logger.info("Ticker %s: %d rijen opgehaald", ticker, len(hist))
        except Exception as exc:
            logger.error("yfinance scrape mislukt voor %s: %s", ticker, exc)

    if not rows:
        raise RuntimeError("Geen marktdata opgehaald — controleer tickers en netwerk")

    df = pd.DataFrame(rows)
    return write_parquet(df, settings.market_parquet_dir, "market_ohlcv")
