# Rational Returns — Project TODO

> Vink af met `[x]` wanneer een taak klaar is.
> Elke fase bouwt voort op de vorige. Start een nieuwe fase pas als de vorige volledig afgevinkt is.

---

## ✅ Fase 0: Fundament (Gedaan)

- [x] NestJS paper trading backend geïntegreerd als `backend/nest/`
- [x] Dual-backend mappenstructuur opgezet (`backend/nest/` + `backend/python/`)
- [x] Root `docker-compose.yml` aangemaakt met 8 services
- [x] FastAPI skeleton (`backend/python/`) met health endpoint
- [x] `.env.example` aangemaakt
- [x] `backend/INTEGRATION.md` — API contract NestJS ↔ FastAPI
- [x] `dossier.md` bijgewerkt met hybride architectuur
- [x] `README.md` herschreven als volledig projectdocument
- [x] `.gitignore` uitgebreid (Node.js, Python, Docker, uploads)
- [x] `.cursorrules` gevuld met coding standards voor beide backends

---

## ✅ Fase 1: NestJS Uitbreiding — Rational Returns Domein (Gedaan)

> Doel: de paper trading basis uitbreiden met de ontbrekende entiteiten en endpoints die Rational Returns nodig heeft vóór de AI-laag gebouwd wordt.

### 1.1 Schema uitbreidingen (`src/drizzle/schema.ts`)

- [x] **`reasoning_logs` tabel toevoegen**
  - `logId`, `botId` (FK), `ticker`, `decision` enum (BUY/SELL/HOLD), `justification` text, `sentimentScore` integer, `confidenceScore` integer, `createdAt`
- [x] **`bot_evaluations` tabel toevoegen**
- [x] **`shock_events` tabel toevoegen**
- [x] **`portfolio_snapshots` tabel toevoegen**
- [x] **`bots` tabel uitbreiden** (config JSONB, allocatedCapital, lastEvaluatedAt, strategyTypeEnum)
- [x] **`transactions` tabel uitbreiden** (source enum, reasoningLogId FK)
- [x] **`stocks` tabel uitbreiden** (sector rename, exchange)
- [x] Drizzle migraties genereren: `pnpm db:generate && pnpm db:migrate`

### 1.2 Nieuwe module: `reasoning/`

- [x] `reasoning.module.ts`, `reasoning.controller.ts`, `reasoning.service.ts`, `reasoning.repository.ts`, `reasoning.dto.ts` aanmaken
- [x] `GET /api/reasoning` — lijst van alle logs (admin only)
- [x] `GET /api/reasoning/bot/:botId` — logs per bot (eigenaar only)
- [x] `GET /api/reasoning/stock/:ticker` — logs per ticker
- [x] `POST /api/reasoning` — aanmaken (intern, via bot evaluation flow)
- [x] WebSocket push: wanneer nieuw reasoning log aangemaakt → emit `reasoningLogCreated` event naar frontend

### 1.3 Nieuwe module: `shock-events/`

- [x] `shock-events.module.ts`, `shock-events.controller.ts`, `shock-events.service.ts`, `shock-events.repository.ts`, `shock-events.dto.ts` aanmaken
- [x] `GET /api/shock-events` — lijst van actieve schokken (auth)
- [x] `GET /api/shock-events/history` — historische schokken
- [x] `POST /api/shock-events` — aanmaken (intern API key, enkel door FastAPI)
- [x] `PATCH /api/shock-events/:id/resolve` — markeren als opgelost (admin)
- [x] WebSocket push: bij nieuwe shock → emit `shockDetected` event

### 1.4 Bestaande modules uitbreiden

**Bot module:**
- [x] `POST /api/bots/:id/evaluate` — trigger een AI-evaluatie voor één ticker (roept `python-ai` aan via HttpModule)
- [x] `GET /api/bots/:id/evaluations` — evaluatiegeschiedenis van een bot
- [x] Bot `config` veld verwerken in Create/Update DTO's en service
- [x] Validatie: `allocatedCapital` mag niet groter zijn dan portfolio-saldo

**Transaction module:**
- [x] `source` en `reasoningLogId` toevoegen aan Create DTO (optioneel, default `MANUAL`)
- [x] Response DTO uitbreiden met `source` en `reasoningLogId`

**Portfolio module:**
- [x] `GET /api/portfolios/:id/performance` — P&L-curve op basis van `portfolio_snapshots`
- [x] `GET /api/portfolios/:id/positions` — huidige openstaande posities (groupby stock)
- [x] Dagelijkse snapshot-logica: scheduler die balans opslaat in `portfolio_snapshots`

**Stock module:**
- [x] `GET /api/stocks/:ticker/sentiment` — proxy naar FastAPI `/sentiment/latest/:ticker`
- [x] `sector` veld verwerken in DTO's (ipv `industry`)
- [x] `exchange` veld toevoegen aan Create/Update DTO

### 1.5 Interne API-beveiliging (NestJS ↔ FastAPI)

- [x] `X-Internal-Api-Key` header guard aanmaken (`InternalApiGuard`)
- [x] `@InternalOnly()` decorator aanmaken
- [x] `INTERNAL_API_KEY` toevoegen aan `.env.example` en `docker-compose.yml`

---

## 🔌 Fase 2: Data Ingestion & Orchestratie (Gedaan)

> Doel: automatische, geplande data-pipelines voor marktkoersen en tekstdata.

### 2.1 Python scrapers (`backend/python/app/services/`)

- [x] **yfinance scraper** — dagelijkse OHLCV-data ophalen voor geconfigureerde tickers
- [x] **Reddit scraper** (PRAW) — posts ophalen van r/investing, r/stocks, r/wallstreetbets
- [x] **Nieuwsscraper** — financiële headlines (RSS + optioneel NewsAPI)
- [x] Data wegschrijven naar lokale Parquet-bestanden in `data/raw/`

### 2.2 DuckDB ETL (`backend/python/app/services/etl/`)

- [x] DuckDB ETL-service aanmaken: leest Parquet → transformeert → laadt naar TimescaleDB
- [x] TimescaleDB schema aanmaken: `market_prices` hypertable (ticker, timestamp, open, high, low, close, volume)
- [x] TimescaleDB schema aanmaken: `sentiment_scores` hypertable (ticker, timestamp, score, label, source)
- [x] Elasticsearch index schema aanmaken: `financial_news` index
- [x] ETL-validatieregels: null-checks, prijsmarges, datum-validatie (`validation.py`)

### 2.3 Apache Airflow DAGs (`pipelines/dags/`)

- [x] Airflow opzetten in Docker Compose (webserver, scheduler, database)
- [x] DAG: `market_data_daily` — yfinance scraper → DuckDB ETL → TimescaleDB
- [x] DAG: `reddit_scraper_hourly` — Reddit scraper → Parquet → Elasticsearch
- [x] DAG: `news_scraper_hourly` — Nieuws scraper → Parquet → Elasticsearch
- [x] DAG: `data_quality_check` — validatie na elke ingestie

---

## 🧠 Fase 3: NLP Pipeline & Sentiment Enrichment

> Doel: ruwe teksten omzetten naar kwantitatieve sentimentscores.

### 3.1 FinBERT service (`backend/python/app/services/finbert_service.py`)

- [ ] FinBERT model laden als singleton bij FastAPI startup (via Hugging Face Transformers)
- [ ] `POST /sentiment/analyze` — sentiment voor één tekst
- [ ] `POST /sentiment/batch` — sentiment voor array van headlines
- [ ] Resultaten opslaan in TimescaleDB `sentiment_scores` tabel via DuckDB ETL

### 3.2 Embedding service (`backend/python/app/services/embedding_service.py`)

- [ ] Sentence-transformers model laden (bv. `all-MiniLM-L6-v2` of financieel getuned model)
- [ ] `POST /embeddings/generate` — genereer vector voor een tekst
- [ ] Embeddings opslaan in pgvector tabel `document_embeddings`
- [ ] pgvector extensie en schema toevoegen aan PostgreSQL

### 3.3 Elasticsearch indexering

- [ ] FastAPI service voor indexeren van nieuws/Reddit in Elasticsearch
- [ ] `GET /search/news?q=...&ticker=...` — full-text search endpoint
- [ ] Airflow DAG koppelen: na scrapen → FinBERT → embeddings → Elasticsearch

### 3.4 Airflow DAG uitbreiden

- [ ] DAG: `nlp_enrichment_daily` — nieuws + Reddit → FinBERT → sentiment opslaan in TimescaleDB
- [ ] DAG: `embedding_pipeline` — teksten → embeddings → pgvector

---

## 🤖 Fase 4: Core Agent & RAG Integratie

> Doel: Llama 3 als redenerende AI-agent met RAG-context.

### 4.1 Ollama setup

- [ ] Ollama service in Docker Compose testen (AMD GPU via ROCm)
- [ ] Llama 3 model pullen: `docker exec rr_ollama ollama pull llama3`
- [ ] GPU-acceleratie verifiëren (Radeon RX 9070 XT)

### 4.2 RAG service (`backend/python/app/services/rag_service.py`)

- [ ] RAG context-ophaalmethode bouwen:
  1. Meest recente sentiment-scores uit TimescaleDB
  2. Relevante headlines uit Elasticsearch
  3. Semantisch vergelijkbare historische analyses via pgvector similarity search
  4. Koerstrend (OHLCV) uit TimescaleDB
- [ ] `POST /rag/context` — gestructureerde context retourneren voor een ticker

### 4.3 Reasoning service (`backend/python/app/services/reasoning_service.py`)

- [ ] Meta-prompt template schrijven (structured JSON output afdwingen)
- [ ] `POST /reasoning/evaluate` — volledige bot-evaluatie:
  1. RAG context ophalen
  2. Context injecteren in Llama 3 prompt
  3. Structured JSON response parsen: `{ decision, justification, sentimentScore, confidenceScore }`
  4. Resultaat terugsturen naar NestJS
- [ ] Shock-detectielogica: als volatiliteit of sentiment-delta een drempel overschrijdt → `POST /api/shock-events` aanroepen op NestJS

### 4.4 NestJS bot-evaluatieflow afronden

- [ ] `POST /api/bots/:id/evaluate` — roept FastAPI `/reasoning/evaluate` aan, verwerkt response:
  1. Reasoning Log opslaan in `reasoning_logs`
  2. Bot-evaluatie loggen in `bot_evaluations`
  3. Bij BUY/SELL: transactie aanmaken in `transactions` (source = BOT)
  4. Portfolio-saldo updaten
  5. WebSocket push van Reasoning Log naar frontend
- [ ] Scheduled evaluation: interval-based bot-evaluatie per actieve bot (configurable)

---

## 🖥️ Fase 5: Frontend Dashboard

> Doel: moderne, datarrijke UI die alle backend-data visualiseert.

### 5.1 Next.js project setup (`frontend/`)

- [ ] Next.js 14+ project aanmaken met TypeScript
- [ ] Shadcn/ui installeren en configureren
- [ ] MagicUI componenten toevoegen
- [ ] Recharts installeren voor grafieken
- [ ] API-client instellen (Axios of TanStack Query) richting NestJS `:3000`
- [ ] WebSocket client instellen (socket.io-client)

### 5.2 Auth flow

- [ ] Login pagina (POST /api/session → JWT opslaan)
- [ ] JWT refresh logica
- [ ] Protected routes middleware

### 5.3 Dashboard pagina's

- [ ] **Dashboard** — portfolio-overzicht, actieve bots, recente alerts
- [ ] **Portfolio detail** — P&L-grafiek (Recharts line chart), openstaande posities, transactiehistorie
- [ ] **Koersgrafiek** — interactieve candlestick/lijn grafiek met FinBERT sentiment-stippen gekleurd op score
- [ ] **Bot beheer** — bot aanmaken/configureren, strategie instellen, evaluatie triggeren
- [ ] **Reasoning Log viewer** — per transactie: volledige LLM-justificatie popup
- [ ] **Watchlist** — aandelen bijhouden + direct sentiment-score tonen
- [ ] **Shock Events feed** — real-time alerts voor marktschokken
- [ ] **Live Chat** — WebSocket chat interface met de bot (vraag stellen over prestaties)

---

## 📊 Fase 6: Observability

> Doel: volledige monitoring van alle services.

- [ ] Prometheus metrics endpoint toevoegen aan NestJS (`/metrics` via `@willsoto/nestjs-prometheus`)
- [ ] Prometheus metrics endpoint toevoegen aan FastAPI (`/metrics` via `prometheus-fastapi-instrumentator`)
- [ ] Grafana datasource configureren (Prometheus + TimescaleDB)
- [ ] Grafana dashboard: NestJS API latency, request rates, error rates
- [ ] Grafana dashboard: FastAPI AI engine latency (FinBERT inference tijd, Llama 3 response tijd)
- [ ] Grafana dashboard: Airflow DAG success/failure rates
- [ ] Grafana dashboard: database health (PostgreSQL connections, query latency)
- [ ] Alerting: Grafana alerts bij DAG failures of hoge error rates

---

## 🚀 Fase 7: Productie & Deployment

- [ ] Multi-stage Dockerfiles voor NestJS en FastAPI (kleinere images)
- [ ] GitHub Actions CI/CD pipeline:
  - [ ] NestJS: lint + E2E tests op elke PR
  - [ ] FastAPI: pytest op elke PR
  - [ ] Docker build verificatie
- [ ] Environment-specifieke configs (development/staging/production)
- [ ] Database backup strategie (PostgreSQL + TimescaleDB)
- [ ] Secrets management (geen plaintext in `.env` in productie)

---

## 📝 Openstaande Architectuurbeslissingen

- [ ] **Pnpm workspace**: overwegen of de root een pnpm-workspace wordt zodat `backend/nest/` en toekomstige `frontend/` als workspaces beheerd worden
- [ ] **Scheduled bot evaluation**: NestJS `@nestjs/schedule` cron-job vs. Airflow DAG — kies één approach
- [ ] **pgvector vs. Qdrant**: pgvector als PostgreSQL-extensie (simpler) of Qdrant als aparte container (performanter voor grote vectordatabases)
- [ ] **Chat interface**: pure WebSocket chat of LangChain-gebaseerde agent met conversation history
