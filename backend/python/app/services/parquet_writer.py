import logging
import os
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

logger = logging.getLogger(__name__)


def ensure_dir(path: str) -> Path:
    p = Path(path)
    p.mkdir(parents=True, exist_ok=True)
    return p


def write_parquet(df: pd.DataFrame, directory: str, prefix: str) -> str:
    """Schrijft een DataFrame weg als dated Parquet-bestand. Retourneert het pad."""
    out_dir = ensure_dir(directory)
    date_str = datetime.now(timezone.utc).strftime("%Y%m%d")
    filename = f"{prefix}_{date_str}.parquet"
    filepath = out_dir / filename
    df.to_parquet(filepath, index=False, engine="pyarrow")
    logger.info("Parquet geschreven: %s (%d rijen)", filepath, len(df))
    return str(filepath)


def read_parquet_glob(directory: str, pattern: str = "*.parquet") -> pd.DataFrame:
    """Leest alle Parquet-bestanden in een directory."""
    path = Path(directory)
    files = sorted(path.glob(pattern))
    if not files:
        return pd.DataFrame()
    frames = [pd.read_parquet(f) for f in files]
    return pd.concat(frames, ignore_index=True)


def list_parquet_files(directory: str) -> list[str]:
    path = Path(directory)
    if not path.exists():
        return []
    return [str(f) for f in sorted(path.glob("*.parquet"))]
