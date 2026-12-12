import logging
from datetime import datetime, timezone

import pandas as pd

logger = logging.getLogger(__name__)


class ValidationError(Exception):
    """Data quality check gefaald — vergelijkbaar met Great Expectations assertion."""


def validate_market_prices(df: pd.DataFrame) -> pd.DataFrame:
    """Null-checks, prijsmarges en datum-validatie voor OHLCV-data."""
    if df.empty:
        raise ValidationError("market_prices: lege dataset")

    required = ["ticker", "time", "open_cents", "high_cents", "low_cents", "close_cents", "volume"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValidationError(f"market_prices: ontbrekende kolommen {missing}")

    null_counts = df[required].isnull().sum()
    if null_counts.any():
        raise ValidationError(f"market_prices: null waarden gevonden: {null_counts[null_counts > 0].to_dict()}")

    if (df["open_cents"] <= 0).any():
        raise ValidationError("market_prices: open_cents moet > 0 zijn")
    if (df["close_cents"] <= 0).any():
        raise ValidationError("market_prices: close_cents moet > 0 zijn")
    if (df["high_cents"] < df["low_cents"]).any():
        raise ValidationError("market_prices: high_cents < low_cents gedetecteerd")
    if (df["high_cents"] < df["open_cents"]).any() or (df["high_cents"] < df["close_cents"]).any():
        raise ValidationError("market_prices: high_cents inconsistent met open/close")

    df["time"] = pd.to_datetime(df["time"], utc=True)
    future = df["time"] > datetime.now(timezone.utc)
    if future.any():
        raise ValidationError(f"market_prices: {future.sum()} rijen met datum in de toekomst")

    logger.info("market_prices validatie geslaagd (%d rijen)", len(df))
    return df


def validate_news(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        raise ValidationError("financial_news: lege dataset")

    required = ["title", "content", "url", "published_at"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValidationError(f"financial_news: ontbrekende kolommen {missing}")

    if df["title"].isnull().any() or (df["title"].str.strip() == "").any():
        raise ValidationError("financial_news: lege titles gevonden")

    df["published_at"] = pd.to_datetime(df["published_at"], utc=True)
    logger.info("financial_news validatie geslaagd (%d rijen)", len(df))
    return df


def validate_reddit(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        raise ValidationError("reddit_posts: lege dataset")

    required = ["title", "subreddit", "published_at"]
    missing = [c for c in required if c not in df.columns]
    if missing:
        raise ValidationError(f"reddit_posts: ontbrekende kolommen {missing}")

    df["published_at"] = pd.to_datetime(df["published_at"], utc=True)
    logger.info("reddit_posts validatie geslaagd (%d rijen)", len(df))
    return df
