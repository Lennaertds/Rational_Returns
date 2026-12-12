import logging
from pathlib import Path

import duckdb
import pandas as pd
import psycopg2
from psycopg2.extras import execute_values

from app.core.config import settings
from app.services.etl.validation import validate_market_prices
from app.services.parquet_writer import list_parquet_files

logger = logging.getLogger(__name__)

INSERT_MARKET_SQL = """
INSERT INTO market_prices
    (ticker, time, open_cents, high_cents, low_cents, close_cents, volume, adjusted_close_cents)
VALUES %s
ON CONFLICT (ticker, time) DO NOTHING
"""


def _load_market_df_from_parquet(parquet_dir: str) -> pd.DataFrame:
    files = list_parquet_files(parquet_dir)
    if not files:
        logger.warning("Geen Parquet-bestanden in %s", parquet_dir)
        return pd.DataFrame()

    con = duckdb.connect()
    paths = ", ".join(f"'{f}'" for f in files)
    query = f"""
        SELECT
            ticker,
            time,
            open_cents,
            high_cents,
            low_cents,
            close_cents,
            volume,
            adjusted_close_cents
        FROM read_parquet([{paths}])
    """
    df = con.execute(query).df()
    con.close()
    return df


def load_market_prices_to_timescale(parquet_dir: str | None = None) -> int:
    """
    DuckDB leest Parquet → validatie → bulk insert naar TimescaleDB market_prices.
    Retourneert aantal ingevoegde rijen.
    """
    directory = parquet_dir or settings.market_parquet_dir
    df = _load_market_df_from_parquet(directory)
    if df.empty:
        return 0

    df = validate_market_prices(df)
    df = df.drop_duplicates(subset=["ticker", "time"])

    rows = [
        (
            row["ticker"],
            row["time"].to_pydatetime() if hasattr(row["time"], "to_pydatetime") else row["time"],
            int(row["open_cents"]),
            int(row["high_cents"]),
            int(row["low_cents"]),
            int(row["close_cents"]),
            int(row["volume"]),
            int(row["adjusted_close_cents"]) if pd.notna(row.get("adjusted_close_cents")) else None,
        )
        for _, row in df.iterrows()
    ]

    conn = psycopg2.connect(settings.timescale_url)
    try:
        with conn.cursor() as cur:
            execute_values(cur, INSERT_MARKET_SQL, rows, page_size=1000)
        conn.commit()
        logger.info("%d market_prices rijen geladen naar TimescaleDB", len(rows))
        return len(rows)
    finally:
        conn.close()


def run_market_etl() -> int:
    """Volledige market pipeline: Parquet → DuckDB → TimescaleDB."""
    return load_market_prices_to_timescale()
