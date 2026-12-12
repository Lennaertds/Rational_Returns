"""Pipeline entry points — aangeroepen door Airflow DAGs en CLI."""

import logging

from app.services.etl.duckdb_etl_service import run_market_etl
from app.services.etl.elasticsearch_loader import load_news_to_elasticsearch, load_reddit_to_elasticsearch
from app.services.etl.validation import validate_market_prices, validate_news, validate_reddit
from app.services.news_scraper import scrape_news
from app.services.parquet_writer import read_parquet_glob
from app.services.reddit_scraper import scrape_reddit
from app.services.yfinance_scraper import scrape_ohlcv
from app.core.config import settings

logger = logging.getLogger(__name__)


def task_scrape_market() -> str:
    return scrape_ohlcv()


def task_etl_market() -> int:
    return run_market_etl()


def task_scrape_reddit() -> str | None:
    return scrape_reddit()


def task_scrape_news() -> str | None:
    return scrape_news()


def task_load_reddit_es() -> int:
    return load_reddit_to_elasticsearch()


def task_load_news_es() -> int:
    return load_news_to_elasticsearch()


def task_validate_all() -> dict:
    results: dict[str, int | str] = {}

    market_df = read_parquet_glob(settings.market_parquet_dir)
    if not market_df.empty:
        validate_market_prices(market_df)
        results["market_prices"] = len(market_df)
    else:
        results["market_prices"] = "geen data"

    news_df = read_parquet_glob(settings.news_parquet_dir)
    if not news_df.empty:
        validate_news(news_df)
        results["financial_news"] = len(news_df)
    else:
        results["financial_news"] = "geen data"

    reddit_df = read_parquet_glob(settings.reddit_parquet_dir)
    if not reddit_df.empty:
        validate_reddit(reddit_df)
        results["reddit_posts"] = len(reddit_df)
    else:
        results["reddit_posts"] = "geen data"

    logger.info("Data quality check voltooid: %s", results)
    return results
