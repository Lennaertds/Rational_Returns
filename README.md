# Rational Returns (Archived)

> **Status: Archived.** Dual-backend paper-trading and market-intelligence platform combining a NestJS operational core with a FastAPI data pipeline. Development paused to focus on agent harnesses and retrieval benchmarking (*Cardine*).

## Goal & Problem

Retail investors are exposed to large volumes of unstructured financial news, social sentiment and market data that are difficult to process systematically. **Rational Returns** was designed to combine quantitative market data with automated text ingestion, storing structured time-series and search indices to support explainable, long-term investment decisions rather than short-term day trading.

---

## Implemented Components

| Component | Status | Description |
| :--- | :--- | :--- |
| **NestJS API** | Complete | Paper-trading backend with JWT + Argon2 auth, user/bot/portfolio/stock/watchlist CRUD, manual and bot order execution, realized P&L, reasoning logs, shock events and WebSocket gateway |
| **Drizzle Schema** | Complete | 14 PostgreSQL tables with migrations, seed data, enums, JSONB configs and relations |
| **E2E Tests** | Complete | 8 test suites (Jest, Supertest, Testcontainers) covering all core endpoints |
| **FastAPI Engine** | Complete | Application skeleton with health endpoint, Pydantic-settings config and lifespan hooks |
| **Data Scrapers** | Complete | Market OHLCV (`yfinance`), Reddit (`PRAW`) and financial news (`RSS` + `NewsAPI`) exporting to Parquet |
| **DuckDB ETL** | Complete | Bulk ingestion from Parquet into TimescaleDB `market_prices` hypertables |
| **Elasticsearch Loader** | Complete | Parquet ingestion into `financial_news` and `reddit_posts` indices |
| **Data Validation** | Complete | Null, price-margin and date validation checks prior to loading |
| **Airflow DAGs** | Complete | 4 scheduled pipelines: `market_data_daily`, `reddit_scraper_hourly`, `news_scraper_hourly`, `data_quality_check` |
| **Storage Schemas** | Complete | TimescaleDB hypertables (`market_prices`, `sentiment_scores`, `benchmark_prices`) and Elasticsearch mappings |
| **Docker Compose** | Complete | 9-service stack (PostgreSQL, TimescaleDB, Elasticsearch, Ollama, NestJS, FastAPI, Prometheus, Grafana, Airflow) |

---

## Unimplemented / Roadmap at Time of Archiving

| Component | Target Phase | Missing Work |
| :--- | :--- | :--- |
| **FinBERT Sentiment** | Phase 3 | `finbert_service.py`, model loading and `/sentiment/analyze` endpoints |
| **Embedding Service** | Phase 3 | `embedding_service.py` and `pgvector` similarity search |
| **OLAP Analytics Endpoints** | Phase 3 | `/internal/analytics/*` aggregation endpoints |
| **Ollama / Llama 3 Reasoning** | Phase 4 | `reasoning_service.py`, RAG context assembly and structured LLM output |
| **Scheduled Bot Evaluations** | Phase 4 | Cron-based automated bot runs via `@nestjs/schedule` |
| **Frontend Dashboard** | Phase 5 | Next.js web interface |
| **Prometheus & Grafana** | Phase 6 | Metrics instrumentation and dashboard provisioning configs |
| **Python Tests** | Phase 3 | `pytest` unit and integration suites |

---

## Architecture


```

Frontend (Next.js — planned)
│
▼  REST + WebSocket
NestJS API (:3000)  ──────────►  FastAPI Data Engine (:8000)
backend/nest/                    backend/python/
• Auth (JWT + Argon2)            • yfinance, Reddit & News scrapers
• Users, Bots, Portfolios        • DuckDB ETL pipeline
• Transactions, Positions        • TimescaleDB schema init
• Reasoning Logs, Shock Events   • Elasticsearch loader
• Watchlists, WebSockets         • Data quality validation
│                                   │
└───────────────┬───────────────────┘
▼
┌───────────────────────────────────────────┐
│  PostgreSQL (:5432) — OLTP (NestJS)       │
│  TimescaleDB (:5433) — OLAP (FastAPI)     │
│  Elasticsearch (:9200) — Full-text search │
│  Ollama (:11434) — Local LLM (planned)    │
└───────────────────────────────────────────┘

```

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Operational Backend** | NestJS, TypeScript, Drizzle ORM |
| **Data & Ingestion Engine** | FastAPI, Python 3.12, Pydantic v2 |
| **Databases** | PostgreSQL 16, TimescaleDB, Elasticsearch 8 |
| **Data Processing** | DuckDB, Apache Parquet, Pandas |
| **Orchestration** | Apache Airflow 2.10 |
| **Infrastructure** | Docker Compose |
| **Testing** | Jest, Supertest, Testcontainers |

---

## Project Structure


```

Rational_Returns/
├── backend/
│   ├── nest/                    # NestJS operational core
│   │   ├── src/                 # Auth, bots, portfolios, stocks, transactions, reasoning, websockets
│   │   ├── migrations/          # Drizzle SQL migrations
│   │   ├── test/                # E2E test suites
│   │   └── Dockerfile
│   ├── python/                  # FastAPI data engine
│   │   ├── app/
│   │   │   ├── core/            # Config & lifespan
│   │   │   ├── db/              # TimescaleDB & Elasticsearch schema init
│   │   │   ├── pipelines/       # Airflow task entry points
│   │   │   ├── services/        # Scrapers, validation, DuckDB ETL & ES loaders
│   │   │   └── models/          # Pydantic schemas
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   └── INTEGRATION.md           # NestJS <-> FastAPI contract
├── pipelines/dags/              # Airflow DAGs
├── docker-compose.yml           # Full 9-service stack
├── .env.example                 # Environment template
└── README.md

```

---

## Local Setup

### Prerequisites

- Docker and Docker Compose
- Node.js >= 20 and `pnpm` (for standalone NestJS development)
- Python >= 3.12 (for standalone FastAPI development)

### Full Stack (Docker)

```bash
# 1. Clone and configure
git clone [https://github.com/Lennaertds/Rational_Returns.git](https://github.com/Lennaertds/Rational_Returns.git)
cd Rational_Returns
cp .env.example .env
# Add at least STOCK_API_KEY (free at [https://finnhub.io/register](https://finnhub.io/register))

# 2. Start all services
docker compose up --build

# 3. (Optional) Load demo data
docker exec rr_nest_api pnpm seed

```

| Service | URL |
| --- | --- |
| NestJS API | `http://localhost:3000/api` |
| NestJS Swagger | `http://localhost:3000/docs` |
| FastAPI Docs | `http://localhost:8000/docs` |
| Airflow | `http://localhost:8080` (`admin` / `admin`) |
| Grafana | `http://localhost:3001` (`admin` / `admin`) |
| Prometheus | `http://localhost:9090` |

### NestJS Standalone

```bash
cd backend/nest
pnpm install
pnpm docker:up
pnpm seed
pnpm test:e2e:full

```

**Demo credentials (after `pnpm seed`):** `test@admin.com` / `password1234` and `test@user.com` / `password123`

---

## Core API Endpoints (NestJS)

Full OpenAPI documentation is available at `/docs` when running.

| Endpoint | Description |
| --- | --- |
| `POST /api/session` | Authenticate and receive JWT |
| `GET/PATCH /api/users/me` | Current user profile |
| `GET/POST /api/bots` | Manage trading bots |
| `POST /api/bots/:id/evaluate` | Trigger bot evaluation |
| `GET/POST /api/portfolios` | Manage portfolios |
| `GET /api/portfolios/:id/performance` | Portfolio P&L curve |
| `GET/POST /api/transactions` | Place manual or bot orders |
| `GET/POST /api/stocks` | Stock management |
| `GET /api/stocks/:ticker/sentiment` | Sentiment proxy to FastAPI |
| `GET/POST /api/watchlists` | Watchlist management |
| `GET /api/reasoning/bot/:botId` | Reasoning logs per bot |
| `GET /api/shock-events` | Active shock events |
| `GET /health` | Health check |

```
