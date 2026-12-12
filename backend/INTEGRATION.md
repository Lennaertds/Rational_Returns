# Backend Integratie-contract
## NestJS (poort 3000) ↔ FastAPI (poort 8000)

De twee backends communiceren via interne HTTP-calls binnen het Docker-netwerk.
NestJS is het single entry point voor de frontend; FastAPI is een interne AI-microservice.

---

## Communicatierichting

```
Frontend (Next.js)
      │
      ▼  (REST + WebSocket)
 NestJS API (3000)          ← frontend praat ENKEL met NestJS
      │
      ├──► FastAPI: AI requests (reasoning, sentiment, RAG)
      └──► FastAPI: Analytics push (transaction events, bot decisions)

 FastAPI AI Engine (8000)   ← enkel bereikbaar via NestJS of Airflow
      │
      └──► TimescaleDB (analytics writes)
      └──► Elasticsearch (document indexing)
      └──► pgvector (embedding writes)
```

FastAPI roept NestJS **nooit** actief aan. Data-flow is unidirectioneel: NestJS → FastAPI.

---

## FastAPI Endpoints — Overzicht per fase

### Fase 2 — Analytics Push (NestJS → FastAPI na elke write-operatie)

Elke keer dat NestJS een transactie of bot-evaluatie aanmaakt, pusht het een **denormalized** kopie
naar FastAPI, die dit naar de TimescaleDB OLAP-laag schrijft.

| Methode | Endpoint | Beschrijving | Caller |
|---|---|---|---|
| `POST` | `/internal/analytics/transaction-event` | Sla denormalized transactie op in TimescaleDB | NestJS (na elke transaction create) |
| `POST` | `/internal/analytics/bot-decision` | Sla denormalized bot-evaluatie op in TimescaleDB | NestJS (na elke bot evaluate) |
| `POST` | `/internal/analytics/portfolio-snapshot` | Dagelijkse portfoliowaarde naar TimescaleDB | NestJS scheduler |
| `POST` | `/internal/analytics/shock-impact` | Registreer nieuwe schok voor impact tracking | FastAPI zelf (na shock detect) |

> Alle `/internal/*` endpoints zijn beveiligd met `X-Internal-Api-Key`.

### Fase 3 — NLP Pipeline

| Methode | Endpoint | Beschrijving | Caller |
|---|---|---|---|
| `GET` | `/sentiment/{ticker}` | Geaggregeerde FinBERT sentiment voor een ticker | NestJS stock service |
| `POST` | `/sentiment/analyze` | FinBERT sentiment score voor een tekst | NestJS bot service |
| `POST` | `/sentiment/batch` | Batch sentimentanalyse voor meerdere headlines | Airflow DAG |
| `POST` | `/embeddings/generate` | Genereer embedding vector voor een tekst | Airflow DAG |

### Fase 4 — RAG & Reasoning

| Methode | Endpoint | Beschrijving | Caller |
|---|---|---|---|
| `POST` | `/rag/context` | Haal relevante RAG-context op voor een ticker | NestJS bot service |
| `POST` | `/reasoning/evaluate` | Volledige bot-evaluatie: RAG + Llama 3 → ReasoningLog | NestJS bot service |
| `GET` | `/reasoning/{ticker}` | Laatste Reasoning Log voor een ticker | NestJS |

### Fase 5 — Analytische Query Endpoints

| Methode | Endpoint | Beschrijving | Caller |
|---|---|---|---|
| `GET` | `/analytics/portfolio/{id}/performance` | Tijdreeks portfoliowaarde + alpha | NestJS portfolio service |
| `GET` | `/analytics/strategy/comparison` | Win rate en P&L per strategie | NestJS dashboard |
| `GET` | `/analytics/sentiment/correlation/{ticker}` | Sentiment-prijscorrelatie over tijd | NestJS |
| `GET` | `/analytics/shocks/{event_id}/impact` | Prijsherstel na een schok | NestJS |
| `GET` | `/analytics/sector/sentiment` | Sentimentoverzicht per sector | NestJS dashboard |

---

## Data Flow: Analytics Push

### Na een transactie (NestJS `transaction.service.ts`)

```typescript
async create(dto: CreateTransactionDto): Promise<Transaction> {
  // 1. OLTP write
  const tx = await this.transactionRepository.create(dto);

  // 2. Position update
  await this.positionRepository.upsert(tx);

  // 3. OLAP push — denormalized record naar TimescaleDB via FastAPI
  await firstValueFrom(
    this.httpService.post(`${this.aiEngineUrl}/internal/analytics/transaction-event`, {
      transactionId: tx.transactionId,
      portfolioId: tx.portfolioId,
      botId: portfolio.botId,
      strategyType: portfolio.bot?.strategyType,
      ticker: stock.ticker,
      sector: stock.sector,
      exchange: stock.exchange,
      time: tx.executedAt,
      type: tx.type,
      source: tx.source,
      quantity: tx.quantity,
      priceCents: tx.priceAtExecution,
      feeCents: tx.feeCents,
      sentimentScoreAtExecution: reasoningLog?.sentimentScore,
      decision: reasoningLog?.decision,
      reasoningLogId: tx.reasoningLogId,
    })
  );

  return tx;
}
```

### Na een bot-evaluatie (NestJS `bot.service.ts`)

```typescript
async evaluate(botId: number, ticker: string): Promise<BotEvaluation> {
  // 1. AI-reasoning via FastAPI
  const reasoning = await this.callFastApiReasoning(botId, ticker);

  // 2. OLTP writes
  const log = await this.reasoningService.create({ botId, ticker, ...reasoning });
  const evaluation = await this.botEvaluationRepository.create({ botId, ticker, ...reasoning });

  // 3. OLAP push
  await firstValueFrom(
    this.httpService.post(`${this.aiEngineUrl}/internal/analytics/bot-decision`, {
      evaluationId: evaluation.evaluationId,
      botId,
      userId: bot.userId,
      strategyType: bot.strategyType,
      ticker,
      time: evaluation.evaluatedAt,
      decision: reasoning.decision,
      outcome: evaluation.outcome,
      sentimentScore: reasoning.sentimentScore,
      confidenceScore: reasoning.confidenceScore,
      priceAtDecisionCents: reasoning.priceAtDecisionCents,
      shockTriggered: !!evaluation.shockEventId,
    })
  );

  return evaluation;
}
```

---

## Gedeelde Data Types

### `TransactionEventPayload` (NestJS → FastAPI)

```typescript
interface TransactionEventPayload {
  transactionId: number;
  portfolioId: number;
  botId: number | null;
  strategyType: string | null;
  ticker: string;
  sector: string | null;
  exchange: string | null;
  time: Date;
  type: 'BUY' | 'SELL';
  source: 'MANUAL' | 'BOT';
  quantity: number;
  priceCents: number;
  feeCents: number;
  sentimentScoreAtExecution: number | null;
  decision: 'BUY' | 'SELL' | 'HOLD' | null;
  reasoningLogId: number | null;
}
```

### `BotDecisionPayload` (NestJS → FastAPI)

```typescript
interface BotDecisionPayload {
  evaluationId: number;
  botId: number;
  userId: number;
  strategyType: string;
  ticker: string;
  sector: string | null;
  time: Date;
  decision: 'BUY' | 'SELL' | 'HOLD';
  outcome: 'TRADE' | 'HOLD' | 'SKIP';
  sentimentScore: number;
  confidenceScore: number;
  priceAtDecisionCents: number | null;
  shockTriggered: boolean;
}
```

### `SentimentResponse` (FastAPI response)

```python
# backend/python/app/models/sentiment.py (Fase 3)
class SentimentResponse(BaseModel):
    ticker: str
    score: float        # -1.0 (bearish) tot 1.0 (bullish)
    label: str          # "positive" | "negative" | "neutral"
    confidence: float   # 0.0 tot 1.0
    article_count: int
    analyzed_at: datetime
```

---

## Environment Variabelen

| Variabele | Service | Waarde (Docker intern) |
|---|---|---|
| `AI_ENGINE_URL` | NestJS | `http://python-ai:8000` |
| `INTERNAL_API_KEY` | NestJS + FastAPI | gedeeld secret voor `/internal/*` endpoints |
| `DATABASE_URL` | NestJS | `postgresql://...@postgres:5432/rational_returns` |
| `TIMESCALE_URL` | FastAPI | `postgresql://...@timescaledb:5432/market_data` |
| `ELASTICSEARCH_URL` | FastAPI | `http://elasticsearch:9200` |
| `OLLAMA_URL` | FastAPI | `http://ollama:11434` |
