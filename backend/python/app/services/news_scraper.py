import logging
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime

import feedparser
import httpx
import pandas as pd

from app.core.config import settings
from app.services.parquet_writer import write_parquet

logger = logging.getLogger(__name__)


def _parse_published(entry: dict) -> datetime:
    if "published_parsed" in entry and entry.published_parsed:
        return datetime(*entry.published_parsed[:6], tzinfo=timezone.utc)
    if "updated_parsed" in entry and entry.updated_parsed:
        return datetime(*entry.updated_parsed[:6], tzinfo=timezone.utc)
    if "published" in entry:
        try:
            return parsedate_to_datetime(entry["published"]).astimezone(timezone.utc)
        except Exception:
            pass
    return datetime.now(timezone.utc)


def _scrape_rss_feeds() -> list[dict]:
    scraped_at = datetime.now(timezone.utc)
    rows: list[dict] = []

    for feed_url in settings.rss_feed_list:
        try:
            parsed = feedparser.parse(feed_url)
            for entry in parsed.entries[:30]:
                rows.append({
                    "title": entry.get("title", "")[:500],
                    "content": entry.get("summary", entry.get("description", ""))[:5000],
                    "ticker": None,
                    "source": parsed.feed.get("title", feed_url),
                    "url": entry.get("link", ""),
                    "published_at": _parse_published(entry),
                    "scraped_at": scraped_at,
                })
            logger.info("RSS feed %s: %d artikelen", feed_url, min(30, len(parsed.entries)))
        except Exception as exc:
            logger.error("RSS scrape mislukt voor %s: %s", feed_url, exc)

    return rows


def _scrape_newsapi() -> list[dict]:
    scraped_at = datetime.now(timezone.utc)
    rows: list[dict] = []

    with httpx.Client(timeout=30.0) as client:
        for ticker in settings.ticker_list[:5]:
            try:
                response = client.get(
                    "https://newsapi.org/v2/everything",
                    params={
                        "q": ticker,
                        "language": "en",
                        "sortBy": "publishedAt",
                        "pageSize": 20,
                        "apiKey": settings.news_api_key,
                    },
                )
                response.raise_for_status()
                for article in response.json().get("articles", []):
                    rows.append({
                        "title": article.get("title", "")[:500],
                        "content": article.get("description", "")[:5000],
                        "ticker": ticker,
                        "source": article.get("source", {}).get("name", "NewsAPI"),
                        "url": article.get("url", ""),
                        "published_at": article.get("publishedAt", scraped_at.isoformat()),
                        "scraped_at": scraped_at,
                    })
                logger.info("NewsAPI %s: artikelen opgehaald", ticker)
            except Exception as exc:
                logger.error("NewsAPI scrape mislukt voor %s: %s", ticker, exc)

    return rows


def scrape_news() -> str | None:
    """Haalt financiële headlines op via RSS (altijd) en NewsAPI (optioneel)."""
    rows = _scrape_rss_feeds()

    if settings.news_api_key:
        rows.extend(_scrape_newsapi())

    if not rows:
        logger.warning("Geen nieuwsartikelen opgehaald")
        return None

    df = pd.DataFrame(rows)
    df["published_at"] = pd.to_datetime(df["published_at"], utc=True)
    return write_parquet(df, settings.news_parquet_dir, "financial_news")
