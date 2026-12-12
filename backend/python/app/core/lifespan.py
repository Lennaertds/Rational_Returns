from contextlib import asynccontextmanager
import logging

from app.db.schema_init import init_olap_schema

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app):
    logger.info("FastAPI startup: OLAP schema initialiseren...")
    init_olap_schema()
    yield
    logger.info("FastAPI shutdown")
