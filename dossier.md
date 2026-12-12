# 🚀 Project Rational Returns (PaperTrader AI)
## 1. Conceptuele Visie & Doelstelling
### 1.1 Het Idee

Rational Returns is een geavanceerd, autonoom investeringsplatform dat kwantitatieve marktinformatie combineert met diepgaande linguïstische sentimentanalyse. Waar traditionele trading bots hoofdzakelijk vertrouwen op technische indicatoren (zoals RSI of MACD), kijkt dit platform naar de onderliggende psychologie van de markt om betere beslissingen te nemen voor de lange termijn (LT).

Het platform lost een fundamenteel probleem op: de overvloed aan ongestructureerde data (nieuws en sociale media) die voor menselijke investeerders onmogelijk realtime te verwerken is. Door sentimentdata te aggregeren en te correleren met historische koersen, probeert de ingebouwde AI-agent de markt niet te "daytraden", maar strategisch posities in te nemen op basis van macro-trends en thematische verschuivingen (timing the market to buy).

### 1.2 Functionele Features

Multi-Source Data Ingestion: Automatische extractie van numerieke beurskoersen (via yfinance) en textuele marktdata (krantenkoppen, financiële nieuwsartikelen en Reddit-communities).

Thema-afzondering & Benchmarking: Het platform isoleert specifieke marktthema's en sectoren en spiegelt de prestaties continu aan een brede marktbenchmark, de S&P 500, om alpha (outperformance) te meten.

Live Chat met de Trading Bot: Gebruikers kunnen via een interactieve interface rechtstreeks vragen stellen aan hun trading bot over de historische prestaties, beslissingen en marktontwikkelingen.

Shock Detectie: Automatische herkenning van abnormale marktvolatiliteit of plotselinge sentiment-omslagen (black swan events), waardoor de bot direct risico-beperkende maatregelen kan nemen.

Explainable AI (Reasoning Log): Elke autonome transactie die de bot initieert, wordt vergezeld door een transparant Reasoning Log. Dit logboek bevat de exacte linguïstische en numerieke justificatie (rechtvaardiging) van de LLM-agent, waardoor de keuzes van het algoritme 100% auditeerbaar en begrijpelijk zijn voor de eindgebruiker.

## 2. Technische Architectuur & Data Stack

Het platform maakt gebruik van een **hybride dual-backend architectuur** en een state-of-the-art hybrid data-store. De volledige stack is lokaal gecontaineriseerd via Docker om onafhankelijkheid en schaalbaarheid te garanderen.

### 2.1 Dual-Backend Architectuur

De backend is bewust opgesplitst in twee gespecialiseerde services die via interne Docker-netwerken met elkaar communiceren:

```
┌─────────────────────────────────┐     ┌──────────────────────────────────┐
│   NestJS API  (poort 3000)      │     │   FastAPI AI Engine (poort 8000) │
│   backend/nest/                 │◄───►│   backend/python/                │
│                                 │     │                                  │
│  • Auth (JWT + Argon2)          │     │  • FinBERT sentimentanalyse      │
│  • Users & Roles (admin/user)   │     │  • RAG pipeline (Llama 3)        │
│  • Bots (trading configuratie)  │     │  • Elasticsearch indexering      │
│  • Portfolios & Transacties     │     │  • TimescaleDB queries           │
│  • Watchlists                   │     │  • yfinance data ingestie        │
│  • WebSockets (live ticker)     │     │  • Reasoning Log generatie       │
│  • Swagger op /docs             │     │  • Swagger op /docs              │
│                                 │     │                                  │
│  Stack: NestJS + TypeScript     │     │  Stack: FastAPI + Python         │
│  ORM: Drizzle + PostgreSQL      │     │  DB: TimescaleDB + Elasticsearch │
└─────────────────────────────────┘     └──────────────────────────────────┘
         │                                          │
         └────────────── PostgreSQL ────────────────┘
                     (Source of Truth)
```

**Communicatiepatroon:** NestJS roept de FastAPI aan via interne HTTP-calls (`AI_ENGINE_URL=http://python-ai:8000`) wanneer AI-functionaliteit nodig is. De frontend communiceert enkel met NestJS.

### 2.2 NestJS Backend — Operationele Kern (`backend/nest/`)

De NestJS backend is de paper trading basis uit een schoolopdracht en vormt de volledig uitgewerkte transactionele laag van het platform.

**Tech stack:**
- Framework: NestJS (modulair, dependency injection)
- Taal: TypeScript (strict, ES2021)
- Database: PostgreSQL via Drizzle ORM
- Auth: JWT (`@nestjs/jwt`) + Argon2 hashing, role-based (user/admin)
- Validatie: `class-validator` + `class-transformer` via globale `ValidationPipe`
- Docs: Swagger op `/docs`
- Security: `helmet` (met CSP), CORS via `ConfigService`
- Realtime: WebSockets via `@nestjs/websockets` + `socket.io`
- Externe API: `@nestjs/axios` voor stock price fetching
- File upload: Multer (avatar uploads)
- Tests: Jest + Supertest (E2E), aparte test-database via Docker Compose

**Entiteiten (Drizzle schema):**

| Entiteit | Beschrijving |
|---|---|
| `users` | Gebruikers met rollen (user/admin), avatar, JWT auth |
| `bots` | Trading bots per user met strategie-type en actief-status |
| `stocks` | Aandelen met ticker, naam, prijs, sector |
| `portfolios` | Portfolios per user/bot met saldo |
| `transactions` | Koop/verkoop-orders met prijs en timestamp |
| `watchlists` | Gebruikers-watchlists |
| `watchlist_stocks` | Junction-tabel: watchlist ↔ stocks |

**Architectuur — strikte gelaagdheid per entiteit:**
1. **Controller** — enkel REST/HTTP routing, Swagger-decorators, guards
2. **Service** — ALLE domeinlogica, ownership-checks, custom exceptions
3. **Repository** — enige laag met DB-toegang (Drizzle queries, geen N+1)
4. **DTO's** — gescheiden request/response DTO's met validators
5. **Module** — bindt de lagen samen

### 2.3 FastAPI Backend — AI/ML Engine (`backend/python/`)

De Python backend is uitsluitend verantwoordelijk voor alles wat Python-ecosysteem vereist: ML-modellen, NLP-pipelines en LLM-integratie.

**Tech stack:**
- Framework: FastAPI (async, performant)
- NLP: FinBERT (sentiment scoring van financiële teksten)
- LLM: Ollama / Llama 3 (lokale inference via GPU)
- Vector store: pgvector (RAG memory / embeddings)
- Time-series: TimescaleDB (historische koersen + sentiment-floats)
- Search: Elasticsearch (full-text news & Reddit indexering)
- Pipeline: Apache Airflow (scraper orchestratie)

### 2.4 Storage & Database Layer (Polyglot Persistence)

| Database | Type | Beheerd door | Gebruik |
|---|---|---|---|
| **PostgreSQL** | RDBMS | NestJS (Drizzle) | Users, bots, portfolios, transacties, watchlists |
| **TimescaleDB** | Time-series | FastAPI | Historische marktkoersen, sentiment-floats over tijd |
| **Elasticsearch** | Full-text search | FastAPI | Krantenkoppen, Reddit-posts (knowledge base) |
| **pgvector** | Vector database | FastAPI | LLM embeddings, RAG memory |
| **DuckDB** | In-process OLAP | FastAPI (Airflow) | ETL: ruwe Parquet-data transformeren naar DB's |

### 2.5 Data Pipelines & MLOps

- **Apache Airflow**: DAG-gebaseerde orchestratie van scrapers (Reddit, yfinance, nieuws)
- **Great Expectations**: Datakwaliteitsvalidatie voor elke pipeline-stap
- **DuckDB**: In-process ETL-engine voor lokale Parquet-verwerking
- **MLflow + DVC**: Experiment tracking + dataset versioning

### 2.6 Intelligence Layer

- **FinBERT**: BERT-model getraind op financiële teksten, genereert sentimentscores
- **Llama 3 via Ollama**: Lokale LLM op Radeon RX 9070 XT GPU
- **RAG Engine**: FastAPI haalt relevante context op uit Elasticsearch + pgvector + TimescaleDB, injecteert dit in Llama 3 en ontvangt een gestructureerd Reasoning Log terug

### 2.7 Interface & Observability

- **Frontend**: Next.js + React met Shadcn/ui en Recharts (koersen + FinBERT sentiment-stippen)
- **Prometheus + Grafana**: Monitoring van beide backends, databases en Airflow DAGs

## 3. Projectstructuur

```
Rational_Returns/
├── backend/
│   ├── nest/                    # NestJS operationele kern (paper trading basis)
│   │   ├── src/
│   │   │   ├── auth/            # JWT guards, decorators, pipes
│   │   │   ├── bot/             # Trading bot CRUD
│   │   │   ├── drizzle/         # Schema, provider, migraties, seed
│   │   │   ├── portfolio/       # Portfolio management
│   │   │   ├── session/         # Auth sessions
│   │   │   ├── stock/           # Stock CRUD + WebSocket gateway
│   │   │   ├── transaction/     # Order execution
│   │   │   ├── user/            # User management + avatar upload
│   │   │   └── watchlist/       # Watchlist + junction-beheer
│   │   ├── migrations/          # Drizzle SQL migraties
│   │   ├── test/                # E2E tests (Jest + Supertest)
│   │   └── docker-compose.yml   # Standalone dev (NestJS + postgres only)
│   │
│   └── python/                  # FastAPI AI/ML engine
│       ├── app/
│       │   ├── api/             # Route handlers (Fase 3-4)
│       │   ├── core/            # Config, dependencies
│       │   ├── models/          # Pydantic schemas
│       │   └── services/        # FinBERT, RAG, Ollama services (Fase 3-4)
│       ├── tests/
│       ├── Dockerfile
│       └── requirements.txt
│
├── frontend/                    # Next.js + React dashboard (Fase 5)
├── pipelines/                   # Apache Airflow DAGs (Fase 2)
│   └── dags/
├── data/                        # Lokale Parquet-opslag (DuckDB ETL)
├── docker/
│   ├── prometheus/prometheus.yml
│   └── grafana/
│       ├── datasources/
│       └── dashboards/
├── docker-compose.yml           # Volledige stack (alle services)
└── .env.example                 # Template voor environment variabelen
```

## 4. Implementatie Strategie & Incrementele Opbouw

**Fase 1 (Huidig): Fundament & Integratie**
- NestJS paper trading backend geïntegreerd als operationele kern
- Dual-backend Docker Compose opzetten (NestJS + FastAPI + alle databases)
- Drizzle schema valideren en uitbreiden voor Rational Returns use cases
- FastAPI skeleton opzetten met health endpoint

**Fase 2: Data Ingestion & Orchestratie**
- Python scrapers bouwen voor Reddit (PRAW) en yfinance
- Apache Airflow DAGs configureren voor automatische scheduling
- Great Expectations validatieregels instellen
- DuckDB ETL pipelines naar TimescaleDB en Elasticsearch

**Fase 3: NLP Pipeline & Enrichment**
- FinBERT pre-processor implementeren in FastAPI
- Sentiment-scores opslaan in TimescaleDB
- Teksten indexeren in Elasticsearch
- Embeddings genereren en opslaan in pgvector

**Fase 4: Core Agent & RAG Integratie**
- Ollama configureren met Llama 3 (GPU-accelerated)
- RAG-service bouwen in FastAPI: context ophalen + Llama 3 aanroepen
- NestJS uitbreiden: bot-beslissingen triggeren FastAPI RAG endpoint
- Reasoning Logs opslaan in PostgreSQL (nieuw schema)

**Fase 5: Frontend Dashboard & Observability**
- Next.js dashboard met Shadcn/ui en Recharts
- Koersgrafiek verrijkt met FinBERT sentiment-stippen
- Reasoning Log popup per transactie
- Grafana dashboards voor infrastructuurmonitoring
