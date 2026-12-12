import logging

import psycopg2
from elasticsearch import Elasticsearch

from app.core.config import settings

logger = logging.getLogger(__name__)

MARKET_PRICES_DDL = """
CREATE TABLE IF NOT EXISTS market_prices (
    id          BIGSERIAL,
    ticker      TEXT        NOT NULL,
    time        TIMESTAMPTZ NOT NULL,
    open_cents  INTEGER     NOT NULL,
    high_cents  INTEGER     NOT NULL,
    low_cents   INTEGER     NOT NULL,
    close_cents INTEGER     NOT NULL,
    volume      BIGINT      NOT NULL DEFAULT 0,
    adjusted_close_cents INTEGER,
    PRIMARY KEY (id, time)
);
"""

SENTIMENT_SCORES_DDL = """
CREATE TABLE IF NOT EXISTS sentiment_scores (
    id              BIGSERIAL,
    ticker          TEXT        NOT NULL,
    time            TIMESTAMPTZ NOT NULL,
    score           REAL        NOT NULL,
    label           TEXT        NOT NULL,
    source          TEXT        NOT NULL DEFAULT 'finbert',
    article_count   INTEGER     NOT NULL DEFAULT 0,
    avg_confidence  REAL,
    PRIMARY KEY (id, time)
);
"""

BENCHMARK_PRICES_DDL = """
CREATE TABLE IF NOT EXISTS benchmark_prices (
    id          BIGSERIAL,
    ticker      TEXT        NOT NULL,
    time        TIMESTAMPTZ NOT NULL,
    close_cents INTEGER     NOT NULL,
    index_name  TEXT        NOT NULL,
    PRIMARY KEY (id, time)
);
"""


def _create_hypertable(cur, table: str, time_column: str = "time") -> None:
    cur.execute(f"""
        SELECT create_hypertable('{table}', '{time_column}', if_not_exists => TRUE);
    """)


def init_timescale_schema() -> None:
    conn = psycopg2.connect(settings.timescale_url)
    conn.autocommit = True
    try:
        with conn.cursor() as cur:
            cur.execute("CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;")
            cur.execute(MARKET_PRICES_DDL)
            cur.execute(SENTIMENT_SCORES_DDL)
            cur.execute(BENCHMARK_PRICES_DDL)

            for table in ("market_prices", "sentiment_scores", "benchmark_prices"):
                _create_hypertable(cur, table)

            cur.execute("""
                CREATE UNIQUE INDEX IF NOT EXISTS idx_market_prices_ticker_time_unique
                ON market_prices (ticker, time);
            """)
            cur.execute("""
                CREATE INDEX IF NOT EXISTS idx_sentiment_scores_ticker_time
                ON sentiment_scores (ticker, time DESC);
            """)
        logger.info("TimescaleDB schema geïnitialiseerd")
    finally:
        conn.close()


FINANCIAL_NEWS_MAPPING = {
    "mappings": {
        "properties": {
            "title":       {"type": "text", "analyzer": "standard"},
            "content":     {"type": "text", "analyzer": "standard"},
            "ticker":      {"type": "keyword"},
            "source":      {"type": "keyword"},
            "url":         {"type": "keyword"},
            "published_at": {"type": "date"},
            "scraped_at":  {"type": "date"},
        }
    }
}

REDDIT_POSTS_MAPPING = {
    "mappings": {
        "properties": {
            "title":       {"type": "text", "analyzer": "standard"},
            "content":     {"type": "text", "analyzer": "standard"},
            "ticker":      {"type": "keyword"},
            "subreddit":   {"type": "keyword"},
            "author":      {"type": "keyword"},
            "url":         {"type": "keyword"},
            "score":       {"type": "integer"},
            "published_at": {"type": "date"},
            "scraped_at":  {"type": "date"},
        }
    }
}


def init_elasticsearch_indices() -> None:
    es = Elasticsearch(settings.elasticsearch_url)
    for index, mapping in [
        ("financial_news", FINANCIAL_NEWS_MAPPING),
        ("reddit_posts", REDDIT_POSTS_MAPPING),
    ]:
        if not es.indices.exists(index=index):
            es.indices.create(index=index, mappings=mapping["mappings"])
            logger.info("Elasticsearch index aangemaakt: %s", index)
        else:
            logger.info("Elasticsearch index bestaat al: %s", index)


def init_olap_schema() -> None:
    try:
        init_timescale_schema()
    except Exception as exc:
        logger.warning("TimescaleDB schema init overgeslagen: %s", exc)
    try:
        init_elasticsearch_indices()
    except Exception as exc:
        logger.warning("Elasticsearch init overgeslagen: %s", exc)
