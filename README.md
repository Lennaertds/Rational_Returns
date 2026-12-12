# Rational Returns 🧠📉

> **Filter financial news and market data into explainable, data-driven sentiment insights for long-term ETF investors.**

A dual-backend paper-trading and investment-intelligence platform with a NestJS operational core and a FastAPI data-pipeline / AI engine. Still in active development — this repo reflects the current state of what is built, not a finished product.

---

## 🎯 Goal & Problem

Retail investors are bombarded with unstructured data — news headlines, Reddit sentiment, earnings reports — that is impossible to process at scale. Rational Returns ingests quantitative market data and financial text, runs it through sentiment analysis and (planned) LLM reasoning, and surfaces a transparent **Reasoning Log** for every trade decision.

The system is designed around **long-term, data-driven investing** — not day-trading.

---

## ✅ Implemented Components

| Component | Status | Description |
|---|---|---|
| **NestJS API** | 🟢 Complete | Paper-trading backend: auth (JWT + Argon2), user/bot/portfolio/stock/watchlist CRUD, order execution (BUY/SELL), transaction history, realized P&L, reasoning logs, shock events, WebSocket gateway |
| **Drizzle Schema** | 🟢 Complete | 14 PostgreSQL tables with migrations, seed data, enums, JSONB configs, relations |
| **E2E Tests** | 🟢 Complete | 8 test suites (Jest + Supertest + Testcontainers) across all major endpoints |
| **FastAPI Skeleton** | 🟢 Complete | App with health endpoint, Pydantic-settings config, lifespan hooks |
| **Data Scrapers** | 🟢 Complete | yfinance (OHLCV → Parquet), Reddit (PRAW → Parquet), News (RSS + NewsAPI → Parquet) |
| **DuckDB ETL** | 🟢 Complete | Parquet → TimescaleDB: `market_prices` hypertable bulk load |
| **Elasticsearch Loader** | 🟢 Complete | Parquet → Elasticsearch: `financial_news` and `reddit_posts` indices |
| **Data Validation** | 🟢 Complete | Null checks, price-margin checks, date validation (replaces Great Expectations) |
| **Airflow DAGs** | 🟢 Complete | 4 DAGs: `market_data_daily`, `reddit_scraper_hourly`, `news_scraper_hourly`, `data_quality_check` |
| **TimescaleDB Schema** | 🟢 Complete | Hypertables for `market_prices`, `sentiment_scores`, `benchmark_prices` |
| **Elasticsearch Mappings** | 🟢 Complete | `financial_news` and `reddit_posts` index mappings |
| **Docker Compose** | 🟢 Complete | 9-service stack (postgres, timescaledb, elasticsearch, ollama, nest-api, python-ai, prometheus, grafana, airflow) |

---

## 🗺️ Architectural Roadmap (Planned / In Progress)

Components designed but **not yet implemented** in code:

| Component | Target Phase | What's Missing |
|---|---|---|
| **FinBERT Sentiment** | 🟡 Fase 3 | `finbert_service.py`, model loading, `/sentiment/analyze`, `/sentiment/batch` endpoints |
| **Embedding Service** | 🟡 Fase 3 | `embedding_service.py`, sentence-transformers, pgvector similarity search |
| **Full OLAP Analytics Endpoints** | 🟡 Fase 3 | `/internal/analytics/*` push endpoints, aggregated queries |
| **Ollama / Llama 3 Integration** | 🟠 Fase 4 | `reasoning_service.py`, RAG context retrieval, structured LLM output |
| **RAG Pipeline** | 🟠 Fase 4 | pgvector setup, context assembly (Elasticsearch + TimescaleDB + embeddings) |
| **Scheduled Bot Evaluations** | 🟠 Fase 4 | Cron-based automated bot evaluation via `@nestjs/schedule` |
| **Frontend Dashboard** | 🔴 Fase 5 | Next.js app (empty directory), no React components |
| **Prometheus + Grafana** | 🔴 Fase 6 | Missing metrics instrumentation and dashboard provisioning files |
| **Python Tests** | 🟡 | No pytest tests exist yet |

---

## 🏗️ Architecture

```
Frontend (Next.js — planned)
         │
         ▼  REST + WebSocket
  NestJS API (:3000)  ──────────►  FastAPI AI Engine (:8000)
    backend/nest/                    backend/python/
    • Auth (JWT + Argon2)            • yfinance scraper
    • Users, Bots, Portfolios        • Reddit scraper (PRAW)
    • Transactions, Positions        • News scraper (RSS + NewsAPI)
    • Reasoning Logs, Shock Events   • DuckDB ETL pipeline
    • Watchlists, WebSockets         • TimescaleDB init
         │                           • Elasticsearch loader
         └──────────┬───────────────────────┘
                    ▼
      ┌───────────────────────────────────────────┐
      │  PostgreSQL (:5432) — OLTP (NestJS)       │
      │  TimescaleDB (:5433) — OLAP (FastAPI)     │
      │  Elasticsearch (:9200) — Full-text search │
      │  Ollama (:11434) — LLM (planned)          │
      └───────────────────────────────────────────┘
```

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| **Backend (Operational)** | NestJS, TypeScript, Drizzle ORM |
| **Backend (Data/AI)** | FastAPI, Python 3.12, Pydantic v2 |
| **Databases** | PostgreSQL 16, TimescaleDB (pg16), Elasticsearch 8 |
| **Data Processing** | DuckDB (in-process OLAP), Apache Parquet, Pandas |
| **Orchestration** | Apache Airflow 2.10 |
| **Infrastructure** | Docker Compose (9 services) |
| **Testing** | Jest, Supertest, Testcontainers |

---

## 📁 Project Structure

```
Rational_Returns/
├── backend/
│   ├── nest/                    # NestJS operational core
│   │   ├── src/
│   │   │   ├── auth/            # JWT guards, decorators
│   │   │   ├── bot/             # Bot CRUD + evaluation
│   │   │   ├── config/          # Environment configs
│   │   │   ├── drizzle/         # Schema, migrations, seed
│   │   │   ├── events/          # WebSocket gateway
│   │   │   ├── health/          # Health endpoint
│   │   │   ├── portfolio/       # Portfolio + positions
│   │   │   ├── reasoning/       # Reasoning logs
│   │   │   ├── session/         # Login/logout
│   │   │   ├── shock-events/    # Shock event management
│   │   │   ├── stock/           # Stocks + WebSocket + sentiment proxy
│   │   │   ├── transaction/     # Order execution
│   │   │   ├── user/            # Users + avatar upload
│   │   │   └── watchlist/       # Watchlists
│   │   ├── migrations/          # Drizzle SQL migrations
│   │   ├── test/                # E2E test suites
│   │   └── Dockerfile
│   │
│   ├── python/                  # FastAPI data/AI engine
│   │   ├── app/
│   │   │   ├── core/            # Config, lifespan
│   │   │   ├── db/              # TimescaleDB + ES schema init
│   │   │   ├── pipelines/       # Airflow task entry points
│   │   │   ├── services/        # Scrapers, ETL, validation
│   │   │   │   └── etl/         # DuckDB ETL, ES loader
│   │   │   └── models/          # Pydantic schemas
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── INTEGRATION.md           # NestJS ↔ FastAPI contract
│
├── pipelines/dags/              # Airflow DAGs
│   ├── market_data_daily.py
│   ├── reddit_scraper_hourly.py
│   ├── news_scraper_hourly.py
│   └── data_quality_check.py
│
├── docker-compose.yml           # Full 9-service stack
├── .env.example                 # Environment template
├── schema.sql                   # (reserved)
└── README.md
```

---

## 🚀 Local Setup

### Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) or Docker Engine + Compose
- [Node.js ≥ 20](https://nodejs.org) + [pnpm](https://pnpm.io) *(NestJS standalone dev)*
- [Python ≥ 3.12](https://python.org) *(FastAPI standalone dev)*

### Full Stack (Docker)

```bash
# 1. Clone and configure
git clone <repo-url>
cd Rational_Returns
cp .env.example .env
# Fill in at least STOCK_API_KEY (free at https://finnhub.io/register)

# 2. Start all services
docker compose up --build

# 3. (Optional) Load demo data
docker exec rr_nest_api pnpm seed
```

| Service | URL |
|---|---|
| NestJS API | http://localhost:3000/api |
| NestJS Swagger | http://localhost:3000/docs |
| FastAPI | http://localhost:8000/docs |
| Airflow | http://localhost:8080 (admin/admin) |
| Grafana | http://localhost:3001 (admin/admin) |
| Prometheus | http://localhost:9090 |

### NestJS Standalone (Fast Development)

```bash
cd backend/nest
pnpm install
pnpm docker:up     # Starts NestJS + PostgreSQL
pnpm seed          # Load demo data
```

### Run E2E Tests

```bash
cd backend/nest
pnpm test:e2e:full  # Starts test DB, runs tests, cleans up
```

### Demo Credentials (after `pnpm seed`)

| Role | Email | Password |
|---|---|---|
| Admin | `test@admin.com` | `password1234` |
| User | `test@user.com` | `password123` |

---

## 🔌 API Endpoints (NestJS)

Full Swagger docs at `http://localhost:3000/docs`.

| Endpoint | Description |
|---|---|
| `POST /api/session` | Login, get JWT |
| `GET/PATCH /api/users/me` | User profile |
| `GET/POST /api/bots` | Manage trading bots |
| `POST /api/bots/:id/evaluate` | Trigger AI evaluation |
| `GET/POST /api/portfolios` | Manage portfolios |
| `GET /api/portfolios/:id/performance` | P&L curve |
| `GET/POST /api/transactions` | Place orders (MANUAL/BOT) |
| `GET/POST /api/stocks` | Stock management |
| `GET /api/stocks/:ticker/sentiment` | Sentiment proxy → FastAPI |
| `GET/POST /api/watchlists` | Watchlist management |
| `GET /api/reasoning/bot/:botId` | Reasoning logs per bot |
| `GET /api/shock-events` | Active shock events |
| `GET /health` | Health check |

---

## 📄 License

UNLICENSED — Private project.