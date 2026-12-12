# Rational Returns 🧠💼

> **An AI-driven paper trading & investment intelligence platform combining a NestJS operational core with a FastAPI AI/ML engine.**

*Note: This repository contains the full project source. The closed-source private engine and proprietary model weights are kept separate.*

---

## 📌 Project Overview

Rational Returns is a production-grade paper trading platform with an embedded AI reasoning engine. It eliminates emotional bias (FOMO and panic) from investment decisions by ingesting thousands of unstructured financial news sources, running them through FinBERT and a local Llama 3 agent, and surfacing a **Reasoning Log** — a transparent, auditable justification for every trade the bot initiates.

---

## 🏗️ Architecture

The system runs as a **dual-backend** with full Docker Compose orchestration:

```
Frontend (Next.js :3001)
        │
        ▼  REST + WebSocket
NestJS API (:3000)  ──────────►  FastAPI AI Engine (:8000)
  backend/nest/                    backend/python/
  • Auth, Users, Bots              • FinBERT sentiment
  • Portfolios, Transactions       • RAG pipeline
  • Reasoning Logs, Shock Events   • Ollama / Llama 3
  • Watchlists, WebSockets         • TimescaleDB queries
        │                                  │
        └──────────┬───────────────────────┘
                   ▼
     ┌─────────────────────────────────────┐
     │  OLTP: PostgreSQL (:5432)           │  ← NestJS / Drizzle
     │  OLAP: TimescaleDB (:5433)          │  ← FastAPI / hypertables
     │  Search: Elasticsearch (:9200)      │  ← FastAPI
     │  LLM: Ollama (:11434)              │  ← FastAPI
     │  Observability: Grafana (:3001)     │
     └─────────────────────────────────────┘
```

See [`dossier.md`](./dossier.md) for the full technical architecture and [`backend/INTEGRATION.md`](./backend/INTEGRATION.md) for the NestJS ↔ FastAPI contract.

---

## 🗄️ Database Architectuur — OLTP vs OLAP

Het platform maakt bewust onderscheid tussen twee fundamenteel verschillende dataverwerking-patronen:

### OLTP — PostgreSQL (NestJS / Drizzle)

**Online Transaction Processing** — genormaliseerde relationele data met ACID-garanties.

Gebruikt voor: transactionele kerndata (orders, portfolios, posities), gebruikersbeheer, AI-outputs (reasoning logs), event-logging (shock events) en notificaties. Elke schrijfoperatie is een kleine, snelle atomische transactie.

![OLTP ERD](https://kroki.io/erd/svg/eNp9VE2P2yAQvfMrct5oD_0FlSrtraqqblc9RJU1iycOCgEXxm7y7zt8GturXmwYmDfvPQZObx7db_E08a9TvTgr56kzcEOhoYzwBkoLZzV6ATMQuG5yWkiHQNh3QEKcvlhimHdLAeVY4GK6J8f7hkdHjxGF8h1IUjMKac1ZDQK0tjICSRgVgU6VcQY9LfivZOWVK_jwD9Ck5BVdqiAn59BQNzoluR5Ksk7gXV7ADFmIfxhZsL5bR2erlWW8sYxXvI9ZyAr9HTQwSATwipQ1MT8NY9YarFL9M4EhRQ82b-gYyT0S007yxAuyLLqTllmmgB3RJK7T2C8W_EDw1igzfLUDV9Z2aKlmP3qUyjMfdoFr3gJvL63LbvfIAnIgUQDqSkqufgN3RaZiDeGd1qf804Hx4fiidlpm_5N_dIV4lznHRvB2cuxmNafywTvKKYCKMxaPUqxptpfUHokI1knryL7u0V8CJ5yDLYtndiJpQ59vWi5sfgl7Y4l1jueAC7R79NKpMfLtkbj3Ur5Db_WcxlmqOH2zpM5KFt6mma77b0s0GMYuaRQ39B64q1lczx8d-WK0MF2wTYyzV0dYm__VwMhlgjifh_tTrCuhD3OnBpfKuUjwl3IxckiZGX0o1-5LmaPReS5Ov4DkRSsf6v8t4_3j0dq70lHzy8uwAlneCej7nBKeusOn5-enA_dPM6uONLGK3sTawxMMEaKfm-wcejq0F3WJrppWRNZpoblUbXgtsF0pz4-otfdAm6Xdqe83ZMyWfFLYwu5XN7LqnflQ9GZ15WjV-5H8fyrcaHg==)

<details>
<summary>OLTP ERD broncode (Kroki/ERD)</summary>

```
[User] *user_id / first_name / last_name / email / roles / avatar_url / created_at
[Bot] *bot_id / +user_id / name / strategy_type / is_active / config / allocated_capital / last_evaluated_at
[Stock] *stock_id / ticker / name / current_price / sector / exchange / last_synced_at
[Portfolio] *portfolio_id / +user_id / +bot_id / name / current_balance
[Position] *position_id / +portfolio_id / +stock_id / quantity / avg_entry_price_cents / total_cost_cents / opened_at / updated_at
[ReasoningLog] *log_id / +bot_id / ticker / decision / sentiment_score / confidence_score / price_at_decision_cents / market_context / created_at
[Transaction] *transaction_id / +portfolio_id / +stock_id / +reasoning_log_id / type / source / quantity / price_at_execution / fee_cents / executed_at
[BotEvaluation] *evaluation_id / +bot_id / +reasoning_log_id / +shock_event_id / ticker / outcome / evaluated_at
[ShockEvent] *event_id / ticker / severity / description / detected_at / resolved_at / source
[Notification] *notification_id / +user_id / +shock_event_id / type / title / message / read / related_entity_type / related_entity_id / created_at
[PortfolioSnapshot] *snapshot_id / +portfolio_id / snapshot_date / total_value_cents / cash_balance_cents / invested_value_cents / total_pnl_cents
[Watchlist] *watchlist_id / +user_id / name / description / created_at
[WatchlistStock] *watchlist_id / *stock_id / added_at

User 1--* Bot
User 1--* Portfolio
User 1--* Watchlist
User 1--* Notification
Bot 1--? Portfolio
Bot 1--* ReasoningLog
Bot 1--* BotEvaluation
Stock 1--* Transaction
Stock 1--* WatchlistStock
Stock 1--* Position
Portfolio 1--* Transaction
Portfolio 1--* PortfolioSnapshot
Portfolio 1--* Position
ReasoningLog 1--? Transaction
ReasoningLog 1--? BotEvaluation
ShockEvent 1--* BotEvaluation
ShockEvent 1--* Notification
Watchlist 1--* WatchlistStock
```
</details>

| Entiteit | Beschrijving |
|---|---|
| `users` | Gebruikers met rollen (user/admin), avatar upload |
| `bots` | Trading bots: strategie-enum, config JSONB, allocated capital |
| `stocks` | Aandelen: ticker, prijs (centen), sector, exchange, lastSyncedAt |
| `portfolios` | Portfolios per user/bot met cash-saldo |
| `positions` | **Actuele openstaande posities** per portfolio — quantity, avgEntryPrice |
| `transactions` | Koop/verkoop orders — source MANUAL/BOT, feeCents |
| `reasoning_logs` | LLM-justificatie + RAG-context + priceAtDecision (kern van het platform) |
| `bot_evaluations` | Audit trail van elke evaluatie — koppeling naar schok die hem triggerde |
| `shock_events` | Marktschokken gedetecteerd door FastAPI |
| `notifications` | Gebruikersmeldingen: bot-trades, schokken, systeemberichten |
| `portfolio_snapshots` | Dagelijkse OLTP-snapshot: cash + investedValue + P&L |
| `watchlists` | Gebruikers-watchlists |
| `watchlist_stocks` | Junction-tabel watchlist ↔ stocks |

---

### OLAP — TimescaleDB + pgvector + Elasticsearch (FastAPI)

**Online Analytical Processing** — geoptimaliseerd voor complexe queries over grote tijdreeksen.

De OLAP-laag is bewust **denormalized**: tabellen bevatten redundante dimensiedata (strategy_type, sector) zodat analytische queries geen JOINs meer nodig hebben. Data komt binnen via twee kanalen:
1. **Event push** (real-time) — NestJS pusht denormalized records naar FastAPI bij elke transactie en bot-evaluatie
2. **Airflow batch** (dagelijks) — External data ingest via yfinance, FinBERT, sector-aggregaties

![OLAP ERD](https://kroki.io/erd/svg/eNp9U01v2zAMvetX9Fyghw4Ddh_aww4DAqS3YBBkibG1yKInUW7y70dZUuIkbU_iNx8fqd1vFQ5Am2A1_BGP1giy-gCBnxEETuClBk9RDLYfqujwvUraYYQqz-gSpyjzN0UCI9c-sfsJXg8j9_qk0zraegNH6RWbxW7LJg7wtNUYPkiM2Syc6sCJiClohhA4wHE1TJ6EmnuW_N4ahlAqasJwrltKxsVYSuaM2NyyNLiu2SXnbByaBipctAKuKmK3wUB7dBY3EPYYRuXb-FPzSFZS5Bx-O6T8RAqKoD9JOk1QUBGScnJWLjWetOKmnXK55Jm6GRb213FGWXeSASgFLyedAddlrI3KTYNaJLF7C8pHpcmif53PHNHFKm_xf4J72VPlFo56UL5v4-SAurB_STHbdBJTPo6K-n7ePTTpZjtSkYQj6JShCQPaxiwEUBG99b102Gd0fIZIL9VdZoLcQLWR6hRtGV9NswxxboWJNOZrvDmby-FVQ5mQ8bbUNtGA-iAp2L6HABnqNlt-jRMT3qDmupfzj2wImbUFyrlwqXTLU3PUuOf2l4v67fu1_sPcFeAQJlQj9zzVK3lBnbLvdezAGOb56nfy6JQTpwCzhXcBLUoaO9bNF2Kn1OXfxFerSGjeGhVRfPR3Hp6fnh4fbg_0i9DVysWK0zvnf8rY4js=)

<details>
<summary>OLAP ERD broncode (Kroki/ERD)</summary>

```
[MarketPrice] *id / ticker / time
open_cents / high_cents / low_cents / close_cents / volume / adjusted_close_cents

[BenchmarkPrice] *id / ticker / time
close_cents / index_name

[SentimentScore] *id / ticker / time
score / label / source / article_count / avg_confidence

[SectorSentiment] *id / sector / time
avg_sentiment_score / article_count / bullish_count / bearish_count / ticker_count

[PortfolioPerformance] *id / portfolio_id / user_id / bot_id / strategy_type / time
total_value_cents / cash_balance_cents / invested_value_cents
daily_return_pct / benchmark_return_pct / alpha_pct

[TransactionEvent] *id / transaction_id / portfolio_id / bot_id / strategy_type
ticker / sector / exchange / time / type / source
quantity / price_cents / total_value_cents / fee_cents
sentiment_score_at_execution / decision / reasoning_log_id

[BotDecision] *id / evaluation_id / bot_id / user_id / strategy_type
ticker / sector / time / decision / outcome
sentiment_score / confidence_score / price_at_decision_cents / shock_triggered

[ShockImpact] *id / event_id / ticker / severity / time
price_at_shock_cents / sentiment_at_shock
price_1h_cents / price_24h_cents / price_7d_cents
sentiment_24h / recovery_pct

[DocumentEmbedding] *id / ticker / content_preview / embedding_dim
source_type / published_at / created_at

PortfolioPerformance 1--* TransactionEvent
PortfolioPerformance 1--* BotDecision
ShockImpact 1--* BotDecision
```
</details>

| Entiteit | Gevuld door | Beschrijving |
|---|---|---|
| `market_prices` | Airflow (yfinance) | OHLCV per ticker per timestamp |
| `benchmark_prices` | Airflow (yfinance) | S&P 500, sector-ETFs voor alpha-berekening |
| `sentiment_scores` | Airflow (FinBERT) | FinBERT-score per ticker per tijdstip |
| `sector_sentiment` | Airflow (aggregatie) | Dagelijks gemiddeld sentiment per sector |
| `portfolio_performance` | NestJS push + Airflow | Portfoliowaarde + alpha — voor performancegrafieken |
| `transaction_events` | NestJS push (real-time) | Denormalized transactie + bot-context voor win rate |
| `bot_decisions` | NestJS push (real-time) | Elke bot-evaluatie: sentiment, confidence, outcome |
| `shock_impact` | FastAPI (detect + follow-up) | Prijsherstel na schokken meten (1u, 24u, 7d) |
| `document_embeddings` | FastAPI (RAG pipeline) | pgvector embeddings voor RAG similarity search |

**Elasticsearch indices** (full-text, beheerd door FastAPI):

| Index | Beschrijving |
|---|---|
| `financial_news` | Nieuwsartikelen met ticker-tags, datum, bron |
| `reddit_posts` | Reddit r/wallstreetbets posts voor retail sentiment |

---

### ETL-brug — DuckDB (in-process, FastAPI)

DuckDB draait **in-process** in de FastAPI-omgeving (geen aparte container). Het leest ruwe Parquet-bestanden uit `data/`, voert transformaties uit en laadt de opgeschoonde data naar TimescaleDB en pgvector. DuckDB is **geen persistente opslag** — enkel een razendsnelle analytische processor.

```
data/raw/*.parquet
      │
      ▼  DuckDB ETL (in-process)
      ├──► TimescaleDB  (market_prices, benchmark_prices, sentiment_scores)
      └──► pgvector     (document_embeddings)
```

### Data Pipeline — NestJS → FastAPI push

```
NestJS: POST /api/transactions
      │
      ├──► PostgreSQL (transaction row — OLTP)
      ├──► position update (positions table)
      └──► FastAPI POST /internal/analytics/transaction-event
                  │
                  └──► TimescaleDB (transaction_events hypertable)

NestJS: POST /api/bots/:id/evaluate
      │
      ├──► PostgreSQL (bot_evaluation row — OLTP)
      └──► FastAPI POST /internal/analytics/bot-decision
                  │
                  └──► TimescaleDB (bot_decisions hypertable)
```

---

## 🎯 Platform Functionaliteiten — Volledig Overzicht

> **Schema coverage:** ✅ Volledig gedekt · ⚠️ Gedeeltelijk (logica/service vereist) · ❌ Schema-uitbreiding nodig · 🔜 Toekomstige fase

---

### 1. Gebruikers & Authenticatie

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Registreren (email + wachtwoord) | `users` |
| ✅ | Inloggen — JWT uitgifte (Argon2 hash) | `users`, NestJS `SessionService` |
| ✅ | Uitloggen | Stateless JWT — client-side token verwijdering |
| ✅ | Rolbeheer: `user` / `admin` | `users.roles` (array enum) |
| ✅ | Profielbeheer (naam, email) | `users` |
| ✅ | Avatar upload | `users.avatarUrl`, Multer |
| ✅ | Interne API-beveiliging (NestJS ↔ FastAPI) | `InternalApiGuard`, `X-Internal-Api-Key` header |
| ⚠️ | Admin gebruikerslijst & deactivatie | `users` tabel aanwezig — admin endpoint ontbreekt |

---

### 2. Portfoliobeheer

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Portfolio aanmaken / bewerken / verwijderen | `portfolios` |
| ✅ | Cash-saldo bijhouden | `portfolios.currentBalance` |
| ✅ | Virtuele storting / opname | `funds_transfers` (DEPOSIT/WITHDRAWAL) |
| ✅ | Return on Invested Capital (ROIC) | `funds_transfers` aggregaat vs `portfolios.currentBalance` |
| ✅ | Dagelijkse portfolio snapshot | `portfolio_snapshots` (cash + invested + P&L) |
| ✅ | Performance grafiek (OLAP) | `portfolio_performance` hypertable |
| ✅ | Benchmark vergelijking (alpha) | `portfolio_performance.alpha_pct` + `benchmark_prices` |
| ⚠️ | Ongerealiseerde P&L live weergave | Berekend: `positions.avgEntryPriceCents` vs `stocks.currentPrice` |
| ⚠️ | Sharpe ratio | Berekend uit `portfolio_performance.daily_return_pct` tijdreeks |
| ⚠️ | Max drawdown | Berekend uit `portfolio_performance.total_value_cents` tijdreeks |

---

### 3. Paper Trading (Orders)

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Manuele BUY order | `transactions` (source=MANUAL) |
| ✅ | Manuele SELL order | `transactions` (source=MANUAL) |
| ✅ | Bot-gegenereerde order | `transactions` (source=BOT) |
| ✅ | Brokerkosten simulatie | `transactions.feeCents` |
| ✅ | Koers op uitvoeringsmoment | `transactions.priceAtExecution` |
| ✅ | Gerealiseerde P&L per SELL | `transactions.realizedPnLCents` |
| ✅ | Koppeling trade ↔ AI-redenering | `transactions.reasoningLogId` → `reasoning_logs` |
| ✅ | Transactiegeschiedenis | `transactions` tabel |
| ✅ | OLAP transactie-event push | `transaction_events` hypertable via FastAPI |

---

### 4. Positiebeheer

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Actuele openstaande posities | `positions` (UNIQUE per portfolio × stock) |
| ✅ | Gewogen gemiddelde aankoopprijs | `positions.avgEntryPriceCents` |
| ✅ | Totale kostprijs per positie | `positions.totalCostCents` |
| ✅ | Posities grouperen per aandeel | `GET /api/portfolios/:id/positions` |
| ⚠️ | Ongerealiseerde P&L per positie | `(currentPrice - avgEntryPrice) × quantity` — berekend bij ophalen |
| ⚠️ | Stop-loss bewaking | Vereist scheduler die `BotConfig.stopLossPercent` bewaakt |
| ⚠️ | Max positiegrootte enforcement | Vereist check in `TransactionService` vs `BotConfig.maxPositionSizePercent` |

---

### 5. Aandelen & Koersen

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Aandelen beheren (CRUD) | `stocks` (ticker, naam, sector, exchange) |
| ✅ | Actuele koers (centen) | `stocks.currentPrice` |
| ✅ | Finnhub sync timestamp | `stocks.lastSyncedAt` |
| ✅ | Sentimentscore ophalen (proxy) | `GET /api/stocks/:ticker/sentiment` → FastAPI |
| ✅ | OHLCV historische koersen (OLAP) | `market_prices` hypertable |
| ⚠️ | Real-time koerspush via WebSocket | Stock gateway aanwezig — Finnhub live feed nog niet geïmplementeerd |
| ⚠️ | Dagelijkse koersupdate via Finnhub | Scheduler aanwezig — sync-logica nog niet gebouwd |

---

### 6. Watchlists

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Watchlists aanmaken / bewerken / verwijderen | `watchlists` |
| ✅ | Aandelen toevoegen aan watchlist | `watchlist_stocks` (junction) |
| ✅ | Aandelen verwijderen uit watchlist | `watchlist_stocks` (cascade delete) |
| ⚠️ | Sentimentoverzicht per watchlist | Batch ophalen via FastAPI `GET /sentiment/{ticker}` per stock |

---

### 7. Bot Configuratie & Beheer

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Bot aanmaken / bewerken / verwijderen | `bots` |
| ✅ | Strategie kiezen | `bots.strategyType` enum (SENTIMENT_LT / MOMENTUM / VALUE / CUSTOM) |
| ✅ | Stop-loss % configureren | `bots.config.stopLossPercent` (JSONB) |
| ✅ | Max positiegrootte % | `bots.config.maxPositionSizePercent` (JSONB) |
| ✅ | Evaluatie-interval configureren | `bots.config.evaluationIntervalHours` (JSONB) |
| ✅ | Sectorfocus instellen | `bots.config.sectors[]` (JSONB) |
| ✅ | Kapitaal alloceren | `bots.allocatedCapital` |
| ✅ | Bot activeren / deactiveren | `bots.isActive` |
| ✅ | Evaluatiegeschiedenis | `bot_evaluations` |
| ✅ | Koppeling evaluatie ↔ schokgebeurtenis | `bot_evaluations.shockEventId` |
| ✅ | OLAP bot-beslissing push | `bot_decisions` hypertable via FastAPI |
| ⚠️ | Expliciete per-ticker bot-watchlist | Nu via `config.sectors[]` — geen `bot_stocks` junction tabel |
| ⚠️ | Automatische evaluatiescheduling | `evaluationIntervalHours` opgeslagen — scheduler nog niet gebouwd |

---

### 8. AI Reasoning Engine (FastAPI)

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | FinBERT sentimentanalyse per tekst | FastAPI `POST /sentiment/analyze` |
| ✅ | Batch nieuws headline analyse | FastAPI `POST /sentiment/batch` |
| ✅ | Sentimentscore over tijd (OLAP) | `sentiment_scores` hypertable |
| ✅ | Sector sentiment aggregatie (OLAP) | `sector_sentiment` hypertable |
| ✅ | RAG context-ophaling per ticker | FastAPI `POST /rag/context`, `document_embeddings` pgvector |
| ✅ | LLM redenering (Llama 3 via Ollama) | FastAPI `POST /reasoning/evaluate` |
| ✅ | Reasoning log opslaan | `reasoning_logs` (justification, decision, sentiment, confidence) |
| ✅ | RAG-context persisteren bij beslissing | `reasoning_logs.marketContext` (JSONB) |
| ✅ | Koers op beslissingsmoment | `reasoning_logs.priceAtDecisionCents` |
| 🔜 | Beslissingsnauwkeurigheid terugkoppelen | Vereist vergelijking `priceAtDecisionCents` vs koers N dagen later |

---

### 9. Schokdetectie & -respons

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Schok aanmaken (intern FastAPI endpoint) | `shock_events`, `@InternalOnly()` guard |
| ✅ | Severity classificatie | `shock_events.severity` (LOW/MEDIUM/HIGH/CRITICAL) |
| ✅ | Marktbreed vs ticker-specifiek | `shock_events.ticker` (nullable) |
| ✅ | Causaliteitsketen: schok → evaluatie | `bot_evaluations.shockEventId` FK |
| ✅ | Schok oplossen | `shock_events.resolvedAt` |
| ✅ | Gebruikersnotificaties bij schok | `notifications` (type=SHOCK), `notifications.shockEventId` |
| ✅ | Schokimpact tracking (OLAP) | `shock_impact` hypertable (1u/24u/7d prijsherstel) |
| ⚠️ | Automatische nood-evaluatie bij CRITICAL | Logica vereist in `BotService` — trigger bij CRITICAL shock |

---

### 10. Notificaties & Real-time

| Status | Functionaliteit | Ondersteunende tabellen / componenten |
|---|---|---|
| ✅ | Notificatie opslaan | `notifications` (TRADE/SHOCK/EVALUATION/SYSTEM) |
| ✅ | Notificatie markeren als gelezen | `notifications.read` |
| ✅ | Koppeling aan schokgebeurtenis | `notifications.shockEventId` |
| ✅ | Koppeling aan entiteit via polymorf patroon | `relatedEntityType` + `relatedEntityId` |
| ✅ | WebSocket gateway | NestJS Socket.IO gateway aanwezig |
| ⚠️ | WebSocket push bij nieuwe notificatie | `notificationCreated` event — nog niet geïmplementeerd |
| ⚠️ | WebSocket push bij reasoning log | `reasoningLogCreated` event — nog niet geïmplementeerd |
| ⚠️ | WebSocket push bij schok | `shockDetected` event — nog niet geïmplementeerd |

---

### 11. Data Ingestie (Airflow + FastAPI)

| Status | Functionaliteit | OLAP doeltabel |
|---|---|---|
| 🔜 | Historische OHLCV-data (yfinance) | `market_prices` |
| 🔜 | Benchmark ETF-data (SPY, QQQ, XLK…) | `benchmark_prices` |
| 🔜 | Nieuws scraping & Elasticsearch indexering | ES index `financial_news` |
| 🔜 | Reddit posts ingestie (r/wallstreetbets) | ES index `reddit_posts` |
| 🔜 | FinBERT batch verwerking van nieuws | `sentiment_scores` |
| 🔜 | Sector sentiment aggregatie | `sector_sentiment` |
| 🔜 | Embedding generatie voor RAG | `document_embeddings` (pgvector) |

---

### 12. Analytische Rapportage (OLAP)

| Status | Analyse | Vereiste hypertables |
|---|---|---|
| ✅ | Portfoliowaarde over tijd | `portfolio_performance` |
| ✅ | Alpha-berekening vs benchmark | `portfolio_performance.alpha_pct` + `benchmark_prices` |
| ✅ | Strategie win rate vergelijking | `transaction_events` + `bot_decisions` |
| ✅ | Gerealiseerde P&L per strategie | `transaction_events.realizedPnLCents` |
| ✅ | Sentiment vs koerscorrelatie | `sentiment_scores` + `market_prices` |
| ✅ | Sector sentiment analyse | `sector_sentiment` |
| ✅ | Bot beslissingsnauwkeurigheid | `bot_decisions` (decision vs outcome) |
| ✅ | Schok impactanalyse (1u/24u/7d) | `shock_impact` |
| ⚠️ | Sharpe ratio | Berekend van `portfolio_performance.daily_return_pct` — niet opgeslagen |
| ⚠️ | Max drawdown | Berekend van `portfolio_performance.total_value_cents` — niet opgeslagen |
| ⚠️ | Dagelijkse koersvolatiliteit per ticker | Niet in `market_prices` — berekend bij query |

---

### 13. Zoeken (Elasticsearch)

| Status | Functionaliteit | ES index |
|---|---|---|
| 🔜 | Full-text zoeken op nieuwsartikelen | `financial_news` |
| 🔜 | Full-text zoeken op Reddit posts | `reddit_posts` |
| 🔜 | Ticker-gebaseerd filteren op nieuws | `financial_news` mapping (ticker field) |
| 🔜 | Datumbereik queries op nieuws | `financial_news` mapping (published_at field) |

---

### 14. Admin & Observability

| Status | Functionaliteit | Component |
|---|---|---|
| ✅ | Admin-rol | `users.roles` array enum |
| ✅ | Schokken aanmaken (admin) | `shock_events`, intern endpoint |
| ✅ | Schokken oplossen (admin) | `PATCH /api/shock-events/:id/resolve` |
| ✅ | Health check endpoint | `GET /health` (public) |
| ⚠️ | Gebruikersbeheer admin-panel | `users` tabel aanwezig — admin LIST/DISABLE endpoints ontbreken |
| 🔜 | Prometheus metrics (NestJS instrumentatie) | Docker service aanwezig — `@willsoto/nestjs-prometheus` nog niet |
| 🔜 | Grafana dashboards | Service aanwezig — datasources nog niet geconfigureerd |

---

### 15. Frontend Dashboard (Fase 5)

| Status | Scherm / Component |
|---|---|
| 🔜 | Dashboard (portfolio overzicht + performance grafiek) |
| 🔜 | Bot management UI (aanmaken, strategie, config) |
| 🔜 | Trading interface (BUY/SELL formulier, transactiehistorie) |
| 🔜 | Posities overzicht (live holdings, unrealized P&L) |
| 🔜 | Sentimentdashboard (per ticker, per sector) |
| 🔜 | Schokgebeurtenisfeed (live via WebSocket) |
| 🔜 | Notificatiecentrum |
| 🔜 | Watchlist beheer |
| 🔜 | Reasoning log viewer (AI-beslissingen inzien) |
| 🔜 | Admin panel |

---

### Schema Coverage Samenvatting

| Domein | OLTP tabellen | OLAP tabellen | Status |
|---|---|---|---|
| Auth & Gebruikers | `users`, `notifications` | — | ✅ Compleet |
| Portfolios | `portfolios`, `funds_transfers`, `portfolio_snapshots` | `portfolio_performance` | ✅ Compleet |
| Paper Trading | `transactions`, `stocks` | `transaction_events` | ✅ Compleet |
| Positiebeheer | `positions` | — | ✅ Compleet |
| Bot Management | `bots`, `bot_evaluations` | `bot_decisions` | ✅ Compleet |
| AI Reasoning | `reasoning_logs` | `bot_decisions` | ✅ Compleet |
| Schokdetectie | `shock_events` | `shock_impact` | ✅ Compleet |
| Watchlists | `watchlists`, `watchlist_stocks` | — | ✅ Compleet |
| Data Ingestie | — | `market_prices`, `sentiment_scores`, `benchmark_prices`, `sector_sentiment` | 🔜 Fase 2 |
| OLAP Analytics | — | 8 hypertables | 🔜 Fase 2 queries |
| Zoeken | — | ES: `financial_news`, `reddit_posts` | 🔜 Fase 3 |
| Observability | — | — | 🔜 Fase 6 |
| Frontend | — | — | 🔜 Fase 5 |

---

## 🚀 Quick Start

### Vereisten
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) of Docker Engine + Compose
- [Node.js ≥ 20](https://nodejs.org) + [pnpm](https://pnpm.io) *(alleen voor NestJS standalone dev)*
- [Python ≥ 3.12](https://python.org) *(alleen voor FastAPI standalone dev)*

### Volledige stack opstarten

```bash
# 1. Kopieer environment variabelen
cp .env.example .env
# Vul minstens STOCK_API_KEY in (gratis via https://finnhub.io/register)
# In productie: vervang AUTH_JWT_SECRET en INTERNAL_API_KEY door sterke random waarden

# 2. Start alle services (postgres, timescaledb, elasticsearch, ollama, nest-api, python-ai, prometheus, grafana)
docker compose up --build

# 3. (Optioneel) Laad demo-data
docker exec rr_nest_api pnpm seed
```

| Service | URL |
|---|---|
| NestJS API | http://localhost:3000/api |
| NestJS Swagger | http://localhost:3000/docs |
| FastAPI Swagger | http://localhost:8000/docs |
| Airflow UI | http://localhost:8080 (admin / zie `AIRFLOW_ADMIN_PASSWORD`) |
| Grafana | http://localhost:3001 |
| Prometheus | http://localhost:9090 |
| Elasticsearch | http://localhost:9200 |

### Alleen NestJS backend (standalone dev)

```bash
cd backend/nest
cp .env.test.example .env.test   # voor E2E tests
# backend/nest/.env bestaat al na de root setup, of maak aan:
# cp ../.. /.env.example .env   (pas DATABASE_URL aan naar localhost:5432)
pnpm install
pnpm docker:up    # start NestJS + postgres (backend/nest/docker-compose.yml)
pnpm seed         # laad demo-data
```

### E2E tests uitvoeren

```bash
cd backend/nest
cp .env.test.example .env.test   # eenmalig
pnpm test:e2e:full               # start test-DB, voert tests uit, ruimt op
```

---

## 🔑 Demo Login Credentials *(na `pnpm seed`)*

| Rol | E-mail | Wachtwoord |
|---|---|---|
| Admin | `test@admin.com` | `password1234` |
| User | `test@user.com` | `password123` |

---

## 🔌 NestJS API Endpoints

Volledige documentatie via Swagger op `http://localhost:3000/docs`.

| Resource | Beschrijving |
|---|---|
| `POST /api/session` | Inloggen, JWT ophalen |
| `DELETE /api/session` | Uitloggen |
| `GET/PATCH /api/users/me` | Eigen profiel |
| `POST /api/users/me/avatar` | Avatar uploaden (Multer) |
| `GET/POST /api/bots` | Trading bots beheren |
| `POST /api/bots/:id/evaluate` | AI-evaluatie triggeren voor een ticker (→ FastAPI) |
| `GET /api/bots/:id/evaluations` | Evaluatiegeschiedenis van een bot |
| `GET/POST /api/portfolios` | Portfolios beheren |
| `GET /api/portfolios/:id/performance` | P&L-curve op basis van dagelijkse snapshots |
| `GET/POST /api/transactions` | Orders plaatsen (MANUAL of BOT) |
| `GET/POST /api/stocks` | Aandelen beheren (admin: POST) |
| `GET /api/stocks/:ticker/sentiment` | Sentimentscore ophalen (→ FastAPI proxy) |
| `GET/POST /api/watchlists` | Watchlists beheren |
| `POST /api/watchlists/:id/stocks/:stockId` | Aandeel aan watchlist toevoegen |
| `GET /api/reasoning/bot/:botId` | Reasoning logs per bot |
| `GET /api/reasoning/stock/:ticker` | Reasoning logs per ticker |
| `GET /api/shock-events` | Actieve marktschokken |
| `POST /api/shock-events` | Schok aanmaken *(intern: FastAPI only)* |
| `PATCH /api/shock-events/:id/resolve` | Schok als opgelost markeren (admin) |
| `GET /health` | Health check (public) |

---

## 🧪 Testen (NestJS E2E)

```bash
cd backend/nest
cp .env.test.example .env.test
pnpm test:e2e:full   # start test-DB, run tests, opruimen
```

E2E tests gebruiken een geïsoleerde PostgreSQL container via `docker-compose.test.yml` (poort 5433).

---

## 📁 Projectstructuur

```
Rational_Returns/
├── backend/
│   ├── nest/                    # NestJS OLTP-kern (paper trading + AI-integratie)
│   │   ├── src/
│   │   │   ├── auth/            # JWT guards, @CurrentUser, @Public, @InternalOnly
│   │   │   ├── bot/             # Bot CRUD + evaluate endpoint + BotEvaluationRepository
│   │   │   ├── common/dto/      # PaginationDto
│   │   │   ├── config/          # Per-environment config (default/dev/prod/test)
│   │   │   ├── drizzle/         # Schema (14 tabellen), provider, migraties, seed
│   │   │   ├── health/          # GET /health
│   │   │   ├── lib/             # HttpExceptionFilter, LoggerMiddleware
│   │   │   ├── portfolio/       # Portfolio CRUD + performance endpoint + SnapshotRepository
│   │   │   ├── reasoning/       # Reasoning Logs CRUD
│   │   │   ├── session/         # Login / logout
│   │   │   ├── shock-events/    # ShockEvent CRUD + InternalOnly POST
│   │   │   ├── stock/           # Stock CRUD + WebSocket gateway + sentiment proxy
│   │   │   ├── transaction/     # Order execution (MANUAL + BOT source)
│   │   │   ├── common/types/    # AuthUser type, analytics.types.ts (OLAP push payloads)
│   │   │   ├── user/            # User CRUD + avatar upload
│   │   │   └── watchlist/       # Watchlist + junction-beheer
│   │   ├── migrations/          # Drizzle SQL migraties (auto-gegenereerd)
│   │   ├── test/                # E2E tests (Jest + Supertest + Testcontainers)
│   │   ├── scripts/             # Demo HTML WebSocket tester
│   │   ├── Dockerfile
│   │   ├── docker-compose.yml       # Standalone dev: NestJS + postgres
│   │   └── docker-compose.test.yml  # Geïsoleerde test-DB
│   │
│   ├── python/                  # FastAPI OLAP/AI engine
│   │   ├── app/
│   │   │   ├── api/             # Routers per domein (Fase 3-4)
│   │   │   ├── core/            # Config, lifespan
│   │   │   ├── db/              # TimescaleDB + Elasticsearch schema init
│   │   │   ├── pipelines/       # Airflow task entry points
│   │   │   ├── services/        # Scrapers + DuckDB ETL + validation
│   │   │   └── models/          # Pydantic v2 schemas (Fase 3)
│   │   ├── Dockerfile
│   │   └── requirements.txt
│   │
│   └── INTEGRATION.md           # NestJS ↔ FastAPI API-contract
│
├── frontend/                    # Next.js + React (Fase 5)
├── pipelines/dags/              # Airflow DAGs (Fase 2)
│   ├── market_data_daily.py
│   ├── reddit_scraper_hourly.py
│   ├── news_scraper_hourly.py
│   └── data_quality_check.py
├── data/                        # Parquet raw data (gitignored, aangemaakt door scrapers)
├── docker/
│   ├── prometheus/prometheus.yml
│   └── grafana/datasources/
├── docker-compose.yml           # Volledige stack (8 services)
├── .env.example                 # Environment variabelen template
├── dossier.md                   # Technische architectuur & faseplanning
└── TODO.md                      # Gefaseerde takenlijst
```

---

## 👨‍💻 Over

2nd-year Applied Computer Science student @ HOGent, specializing in AI, data architectures, and MLOps.

- **LinkedIn:** [lennaert-de-schepper-b40649334](https://www.linkedin.com/in/lennaert-de-schepper-b40649334)
- **Email:** lennaert.de.schepper@gmail.com
- **Looking for:** High-end internship 2026-2027 in Paris AI ecosystem (Data Engineering / MLOps)
