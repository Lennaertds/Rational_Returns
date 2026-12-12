import logging
from datetime import datetime, timezone

import pandas as pd
from elasticsearch import Elasticsearch, helpers

from app.core.config import settings
from app.services.etl.validation import validate_news, validate_reddit
from app.services.parquet_writer import list_parquet_files, read_parquet_glob

logger = logging.getLogger(__name__)


def _index_documents(index: str, documents: list[dict]) -> int:
    es = Elasticsearch(settings.elasticsearch_url)
    actions = [
        {"_index": index, "_source": doc}
        for doc in documents
    ]
    success, _ = helpers.bulk(es, actions, raise_on_error=False)
    logger.info("%d documenten geïndexeerd in %s", success, index)
    return success


def load_news_to_elasticsearch(parquet_dir: str | None = None) -> int:
    directory = parquet_dir or settings.news_parquet_dir
    files = list_parquet_files(directory)
    if not files:
        return 0

    df = read_parquet_glob(directory)
    df = validate_news(df)
    df = df.drop_duplicates(subset=["url"])

    documents = []
    for _, row in df.iterrows():
        documents.append({
            "title": row["title"],
            "content": row["content"],
            "ticker": row.get("ticker"),
            "source": row.get("source", "unknown"),
            "url": row["url"],
            "published_at": pd.Timestamp(row["published_at"]).isoformat(),
            "scraped_at": pd.Timestamp(row.get("scraped_at", datetime.now(timezone.utc))).isoformat(),
        })

    return _index_documents("financial_news", documents)


def load_reddit_to_elasticsearch(parquet_dir: str | None = None) -> int:
    directory = parquet_dir or settings.reddit_parquet_dir
    files = list_parquet_files(directory)
    if not files:
        return 0

    df = read_parquet_glob(directory)
    df = validate_reddit(df)
    df = df.drop_duplicates(subset=["post_id"])

    documents = []
    for _, row in df.iterrows():
        documents.append({
            "title": row["title"],
            "content": row.get("content", ""),
            "ticker": row.get("ticker"),
            "subreddit": row["subreddit"],
            "author": row.get("author", "[deleted]"),
            "url": row["url"],
            "score": int(row.get("score", 0)),
            "published_at": pd.Timestamp(row["published_at"]).isoformat(),
            "scraped_at": pd.Timestamp(row.get("scraped_at", datetime.now(timezone.utc))).isoformat(),
        })

    return _index_documents("reddit_posts", documents)
