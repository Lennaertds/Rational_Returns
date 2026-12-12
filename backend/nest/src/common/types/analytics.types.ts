/**
 * analytics.types.ts
 *
 * TypeScript interfaces voor de NestJS → FastAPI analytics push payloads.
 * Dit zijn de contracten voor de denormalized OLAP records die NestJS verstuurt
 * naar FastAPI na elke transactie of bot-evaluatie.
 *
 * BELANGRIJK: Dit zijn geen Drizzle-tabeldefinities.
 * De bijhorende TimescaleDB-tabellen worden beheerd door FastAPI (SQLAlchemy).
 * Zie: backend/python/app/db/olap_models.py
 * Zie: backend/INTEGRATION.md §Data Flow
 */

// ─── TRANSACTION EVENT ────────────────────────────────────────────────────────
// POST http://python-ai:8000/internal/analytics/transaction-event
// Verstuurd door TransactionService na elke succesvolle BUY of SELL.

export interface TransactionEventPayload {
    transactionId: number;
    portfolioId: number;
    botId: number | null;
    strategyType: string | null;      // 'SENTIMENT_LT' | 'MOMENTUM' | 'VALUE' | 'CUSTOM'
    ticker: string;
    sector: string | null;
    exchange: string | null;
    time: Date;
    type: 'BUY' | 'SELL';
    source: 'MANUAL' | 'BOT';
    quantity: number;
    priceCents: number;
    totalValueCents: number;          // quantity × priceCents
    feeCents: number;
    realizedPnLCents: number | null;  // null bij BUY; ingevuld bij SELL
    sentimentScoreAtExecution: number | null;
    decision: 'BUY' | 'SELL' | 'HOLD' | null;
    reasoningLogId: number | null;
}

// ─── BOT DECISION ─────────────────────────────────────────────────────────────
// POST http://python-ai:8000/internal/analytics/bot-decision
// Verstuurd door BotService na elke bot-evaluatie (ook zonder resulterende trade).

export interface BotDecisionPayload {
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
    shockEventId: number | null;
}

// ─── PORTFOLIO SNAPSHOT ───────────────────────────────────────────────────────
// POST http://python-ai:8000/internal/analytics/portfolio-snapshot
// Verstuurd door de dagelijkse NestJS scheduler.

export interface PortfolioSnapshotPayload {
    portfolioId: number;
    userId: number;
    botId: number | null;
    strategyType: string | null;
    time: Date;
    totalValueCents: number;
    cashBalanceCents: number;
    investedValueCents: number;
    totalPnLCents: number;
    dailyReturnPct: number | null;
    benchmarkReturnPct: number | null;
}
