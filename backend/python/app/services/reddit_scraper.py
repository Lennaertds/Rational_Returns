import logging
import re
from datetime import datetime, timezone

import pandas as pd

from app.core.config import settings
from app.services.parquet_writer import write_parquet

logger = logging.getLogger(__name__)

TICKER_PATTERN = re.compile(r"\$([A-Z]{1,5})\b")


def _extract_tickers(text: str) -> list[str]:
    return list(set(TICKER_PATTERN.findall(text.upper())))


def scrape_reddit(limit_per_sub: int = 50) -> str | None:
    """
    Haalt posts op van geconfigureerde subreddits via PRAW.
    Slaat over als Reddit-credentials ontbreken.
    """
    if not settings.reddit_client_id or not settings.reddit_client_secret:
        logger.warning("Reddit credentials ontbreken — scrape overgeslagen")
        return None

    import praw

    reddit = praw.Reddit(
        client_id=settings.reddit_client_id,
        client_secret=settings.reddit_client_secret,
        user_agent=settings.reddit_user_agent,
    )

    scraped_at = datetime.now(timezone.utc)
    rows: list[dict] = []

    for sub_name in settings.subreddit_list:
        try:
            subreddit = reddit.subreddit(sub_name)
            for post in subreddit.hot(limit=limit_per_sub):
                text = f"{post.title} {post.selftext or ''}"
                tickers = _extract_tickers(text)
                rows.append({
                    "post_id": post.id,
                    "title": post.title,
                    "content": (post.selftext or "")[:5000],
                    "ticker": tickers[0] if tickers else None,
                    "tickers": ",".join(tickers) if tickers else None,
                    "subreddit": sub_name,
                    "author": str(post.author) if post.author else "[deleted]",
                    "url": f"https://reddit.com{post.permalink}",
                    "score": post.score,
                    "published_at": datetime.fromtimestamp(post.created_utc, tz=timezone.utc),
                    "scraped_at": scraped_at,
                })
            logger.info("Subreddit r/%s: %d posts opgehaald", sub_name, limit_per_sub)
        except Exception as exc:
            logger.error("Reddit scrape mislukt voor r/%s: %s", sub_name, exc)

    if not rows:
        logger.warning("Geen Reddit posts opgehaald")
        return None

    df = pd.DataFrame(rows)
    return write_parquet(df, settings.reddit_parquet_dir, "reddit_posts")
