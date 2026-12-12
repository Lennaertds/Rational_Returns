import { relations } from 'drizzle-orm';
import {
    pgTable, serial, text, integer, timestamp, jsonb,
    uniqueIndex, primaryKey, pgEnum, boolean, date,
} from 'drizzle-orm/pg-core';

// ─── ENUMS ────────────────────────────────────────────────────────────────────

export const roleEnum = pgEnum('role', ['user', 'admin']);

export const strategyTypeEnum = pgEnum('strategy_type', [
    'SENTIMENT_LT',  // Sentiment-gedreven lange-termijn (kern van Rational Returns)
    'MOMENTUM',
    'VALUE',
    'CUSTOM',
]);

export const transactionSourceEnum = pgEnum('transaction_source', ['MANUAL', 'BOT']);
export const transactionTypeEnum = pgEnum('transaction_type', ['BUY', 'SELL']);
export const decisionEnum = pgEnum('decision', ['BUY', 'SELL', 'HOLD']);
export const evaluationOutcomeEnum = pgEnum('evaluation_outcome', ['TRADE', 'HOLD', 'SKIP']);
export const shockSeverityEnum = pgEnum('shock_severity', ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
export const notificationTypeEnum = pgEnum('notification_type', [
    'TRADE',         // Bot heeft een transactie uitgevoerd
    'SHOCK',         // Marktschok gedetecteerd
    'EVALUATION',    // Bot heeft een aandeel geëvalueerd
    'SYSTEM',        // Systeemmelding (migratie, fout, etc.)
]);

export const fundTransferTypeEnum = pgEnum('fund_transfer_type', [
    'DEPOSIT',       // Virtuele storting — initieel papierkapitaal of bijstorting
    'WITHDRAWAL',    // Virtuele opname — winst nemen uit portfolio
]);

// ─── JSONB TYPES ──────────────────────────────────────────────────────────────

export interface BotConfig {
    sectors?: string[];
    themes?: string[];
    stopLossPercent?: number;          // Bv. 5 = stop loss bij -5%
    maxPositionSizePercent?: number;   // Max % van portfolio per positie
    evaluationIntervalHours?: number;  // Hoe vaak de bot evalueert
}

export interface MarketContext {
    sentimentTrend7d?: number;    // Gemiddelde sentiment afgelopen 7 dagen
    priceChange7dPct?: number;    // Koerswijziging afgelopen 7 dagen in %
    recentNewsCount?: number;     // Aantal relevante nieuwsartikelen gebruikt
    topHeadlines?: string[];      // Top-3 headlines die de beslissing beïnvloedden
    similarHistoricalDecisions?: number; // Aantal vergelijkbare historische beslissingen
}

// ─── 1. USERS ─────────────────────────────────────────────────────────────────

export const users = pgTable('users', {
    userId: serial('user_id').primaryKey(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    email: text('email').notNull().unique(),
    passwordHash: text('password_hash').notNull(),
    roles: roleEnum('roles').array().notNull().default(['user']),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
    emailIdx: uniqueIndex('idx_user_email_unique').on(table.email),
}));

export const usersRelations = relations(users, ({ many }) => ({
    bots: many(bots),
    portfolios: many(portfolios),
    watchlists: many(watchlists),
    notifications: many(notifications),
}));

// ─── 2. BOTS ──────────────────────────────────────────────────────────────────

export const bots = pgTable('bots', {
    botId: serial('bot_id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.userId),
    name: text('name').notNull(),
    strategyType: strategyTypeEnum('strategy_type').notNull().default('SENTIMENT_LT'),
    isActive: boolean('is_active').default(true).notNull(),
    config: jsonb('config').$type<BotConfig>().notNull().default({}),
    allocatedCapital: integer('allocated_capital').default(0).notNull(), // in centen
    lastEvaluatedAt: timestamp('last_evaluated_at'),
});

export const botsRelations = relations(bots, ({ one, many }) => ({
    user: one(users, { fields: [bots.userId], references: [users.userId] }),
    portfolio: one(portfolios, { fields: [bots.botId], references: [portfolios.botId] }),
    reasoningLogs: many(reasoningLogs),
    evaluations: many(botEvaluations),
}));

// ─── 3. STOCKS ────────────────────────────────────────────────────────────────

export const stocks = pgTable('stocks', {
    stockId: serial('stock_id').primaryKey(),
    ticker: text('ticker').notNull().unique(),
    name: text('name').notNull(),
    currentPrice: integer('current_price').notNull(), // in centen
    sector: text('sector'),
    exchange: text('exchange'),    // bv. 'NASDAQ', 'NYSE', 'EURONEXT'
    lastSyncedAt: timestamp('last_synced_at'), // wanneer Finnhub de prijs het laatste bijwerkte
});

export const stocksRelations = relations(stocks, ({ many }) => ({
    watchlistStocks: many(watchlistStocks),
    transactions: many(transactions),
    positions: many(positions),
}));

// ─── 4. PORTFOLIOS ────────────────────────────────────────────────────────────

export const portfolios = pgTable('portfolios', {
    portfolioId: serial('portfolio_id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.userId),
    botId: integer('bot_id').references(() => bots.botId),
    name: text('name').notNull(),
    currentBalance: integer('current_balance').default(0).notNull(), // cash in centen
});

export const portfoliosRelations = relations(portfolios, ({ one, many }) => ({
    user: one(users, { fields: [portfolios.userId], references: [users.userId] }),
    bot: one(bots, { fields: [portfolios.botId], references: [bots.botId] }),
    transactions: many(transactions),
    snapshots: many(portfolioSnapshots),
    positions: many(positions),
    fundsTransfers: many(fundsTransfers),
}));

// ─── 5. POSITIONS ─────────────────────────────────────────────────────────────
// Actuele openstaande posities per portfolio. Wordt bijgehouden na elke transactie.
// Zonder deze tabel is het onmogelijk om efficiënt te weten wat een portfolio bezit.

export const positions = pgTable('positions', {
    positionId: serial('position_id').primaryKey(),
    portfolioId: integer('portfolio_id').notNull().references(() => portfolios.portfolioId),
    stockId: integer('stock_id').notNull().references(() => stocks.stockId),
    quantity: integer('quantity').notNull(),                           // totaal aantal aandelen
    avgEntryPriceCents: integer('avg_entry_price_cents').notNull(),    // gewogen gemiddelde aankoopprijs
    totalCostCents: integer('total_cost_cents').notNull(),             // quantity × avgEntryPrice
    openedAt: timestamp('opened_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => ({
    uniquePosition: uniqueIndex('idx_position_portfolio_stock').on(t.portfolioId, t.stockId),
}));

export const positionsRelations = relations(positions, ({ one }) => ({
    portfolio: one(portfolios, { fields: [positions.portfolioId], references: [portfolios.portfolioId] }),
    stock: one(stocks, { fields: [positions.stockId], references: [stocks.stockId] }),
}));

// ─── 6. REASONING LOGS ───────────────────────────────────────────────────────
// LLM-justificatie per bot-evaluatie. Kern van het Rational Returns platform.

export const reasoningLogs = pgTable('reasoning_logs', {
    logId: serial('log_id').primaryKey(),
    botId: integer('bot_id').notNull().references(() => bots.botId),
    ticker: text('ticker').notNull(),
    decision: decisionEnum('decision').notNull(),
    justification: text('justification').notNull(),
    sentimentScore: integer('sentiment_score').notNull(),     // -100 tot 100
    confidenceScore: integer('confidence_score').notNull(),   // 0 tot 100
    priceAtDecisionCents: integer('price_at_decision_cents'), // koers op moment van beslissing
    marketContext: jsonb('market_context').$type<MarketContext>(), // RAG-context die de LLM gebruikte
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const reasoningLogsRelations = relations(reasoningLogs, ({ one, many }) => ({
    bot: one(bots, { fields: [reasoningLogs.botId], references: [bots.botId] }),
    transactions: many(transactions),
    evaluations: many(botEvaluations),
}));

// ─── 7. TRANSACTIONS ─────────────────────────────────────────────────────────

export const transactions = pgTable('transactions', {
    transactionId: serial('transaction_id').primaryKey(),
    portfolioId: integer('portfolio_id').notNull().references(() => portfolios.portfolioId),
    stockId: integer('stock_id').notNull().references(() => stocks.stockId),
    reasoningLogId: integer('reasoning_log_id').references(() => reasoningLogs.logId),
    type: transactionTypeEnum('type').notNull(),
    source: transactionSourceEnum('source').notNull().default('MANUAL'),
    quantity: integer('quantity').notNull(),
    priceAtExecution: integer('price_at_execution').notNull(),  // in centen
    feeCents: integer('fee_cents').notNull().default(0),        // brokerkosten
    realizedPnLCents: integer('realized_pnl_cents'),            // null bij BUY; (verkoopprijs - gem. aankoopprijs) × qty bij SELL
    executedAt: timestamp('executed_at').defaultNow().notNull(),
});

export const transactionsRelations = relations(transactions, ({ one }) => ({
    portfolio: one(portfolios, { fields: [transactions.portfolioId], references: [portfolios.portfolioId] }),
    stock: one(stocks, { fields: [transactions.stockId], references: [stocks.stockId] }),
    reasoningLog: one(reasoningLogs, { fields: [transactions.reasoningLogId], references: [reasoningLogs.logId] }),
}));

// ─── 8. BOT EVALUATIONS ───────────────────────────────────────────────────────
// Audit trail: elke keer dat de bot een aandeel evalueert, ook zonder trade.
// shockEventId koppelt een evaluatie aan de schok die hem triggerde.

export const botEvaluations = pgTable('bot_evaluations', {
    evaluationId: serial('evaluation_id').primaryKey(),
    botId: integer('bot_id').notNull().references(() => bots.botId),
    ticker: text('ticker').notNull(),
    outcome: evaluationOutcomeEnum('outcome').notNull(),
    reasoningLogId: integer('reasoning_log_id').references(() => reasoningLogs.logId),
    shockEventId: integer('shock_event_id').references(() => shockEvents.eventId), // null = reguliere evaluatie
    evaluatedAt: timestamp('evaluated_at').defaultNow().notNull(),
});

export const botEvaluationsRelations = relations(botEvaluations, ({ one }) => ({
    bot: one(bots, { fields: [botEvaluations.botId], references: [bots.botId] }),
    reasoningLog: one(reasoningLogs, { fields: [botEvaluations.reasoningLogId], references: [reasoningLogs.logId] }),
    shockEvent: one(shockEvents, { fields: [botEvaluations.shockEventId], references: [shockEvents.eventId] }),
}));

// ─── 9. SHOCK EVENTS ──────────────────────────────────────────────────────────
// Marktschokken gedetecteerd door FastAPI.
// Verbonden met botEvaluations (causaliteit: schok → evaluatie → [trade]).

export const shockEvents = pgTable('shock_events', {
    eventId: serial('event_id').primaryKey(),
    ticker: text('ticker'),                                             // null = marktbreed event
    severity: shockSeverityEnum('severity').notNull(),
    description: text('description').notNull(),
    detectedAt: timestamp('detected_at').defaultNow().notNull(),
    resolvedAt: timestamp('resolved_at'),
    source: text('source').notNull().default('python-ai'),
});

export const shockEventsRelations = relations(shockEvents, ({ many }) => ({
    botEvaluations: many(botEvaluations),  // welke bot-evaluaties werden getriggerd door deze schok
    notifications: many(notifications),    // welke gebruikersmeldingen werden aangemaakt
}));

// ─── 10. NOTIFICATIONS ────────────────────────────────────────────────────────
// Gebruikersmeldingen: bot-trades, schokken en systeemberichten.
// Worden via WebSocket gepusht naar de frontend zodra ze aangemaakt worden.

export const notifications = pgTable('notifications', {
    notificationId: serial('notification_id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.userId),
    type: notificationTypeEnum('type').notNull(),
    title: text('title').notNull(),
    message: text('message').notNull(),
    read: boolean('read').default(false).notNull(),
    relatedEntityType: text('related_entity_type'), // 'transaction' | 'shock_event' | 'bot_evaluation'
    relatedEntityId: integer('related_entity_id'),   // ID van de gerelateerde entiteit
    shockEventId: integer('shock_event_id').references(() => shockEvents.eventId),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
    user: one(users, { fields: [notifications.userId], references: [users.userId] }),
    shockEvent: one(shockEvents, { fields: [notifications.shockEventId], references: [shockEvents.eventId] }),
}));

// ─── 11. PORTFOLIO SNAPSHOTS ───────────────────────────────────────────────────
// Dagelijkse OLTP-snapshot van portfoliowaarde.
// TimescaleDB bevat de rijkere analytische versie (portfolio_performance_ts).

export const portfolioSnapshots = pgTable('portfolio_snapshots', {
    snapshotId: serial('snapshot_id').primaryKey(),
    portfolioId: integer('portfolio_id').notNull().references(() => portfolios.portfolioId),
    snapshotDate: date('snapshot_date').notNull(),
    totalValueCents: integer('total_value_cents').notNull(),  // cash + marktwaarde posities
    cashBalanceCents: integer('cash_balance_cents').notNull(), // enkel cash
    investedValueCents: integer('invested_value_cents').notNull(), // marktwaarde open posities
    totalPnLCents: integer('total_pnl_cents').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const portfolioSnapshotsRelations = relations(portfolioSnapshots, ({ one }) => ({
    portfolio: one(portfolios, { fields: [portfolioSnapshots.portfolioId], references: [portfolios.portfolioId] }),
}));

// ─── 12. FUNDS TRANSFERS ──────────────────────────────────────────────────────
// Geschiedenis van virtuele stortingen en opnames per portfolio.
// Zonder deze tabel is Return on Invested Capital (ROIC) onberekenbaar:
// je weet wel hoeveel het portfolio nu waard is, maar niet hoeveel je ooit ingezet hebt.

export const fundsTransfers = pgTable('funds_transfers', {
    transferId: serial('transfer_id').primaryKey(),
    portfolioId: integer('portfolio_id').notNull().references(() => portfolios.portfolioId),
    type: fundTransferTypeEnum('type').notNull(),
    amountCents: integer('amount_cents').notNull(), // altijd positief; richting bepaalt `type`
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const fundsTransfersRelations = relations(fundsTransfers, ({ one }) => ({
    portfolio: one(portfolios, { fields: [fundsTransfers.portfolioId], references: [portfolios.portfolioId] }),
}));

// ─── 13. WATCHLISTS ───────────────────────────────────────────────────────────

export const watchlists = pgTable('watchlists', {
    watchlistId: serial('watchlist_id').primaryKey(),
    userId: integer('user_id').notNull().references(() => users.userId),
    name: text('name').notNull(),
    description: text('description'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const watchlistsRelations = relations(watchlists, ({ one, many }) => ({
    user: one(users, { fields: [watchlists.userId], references: [users.userId] }),
    watchlistStocks: many(watchlistStocks),
}));

// ─── 14. WATCHLIST_STOCKS (Junction) ──────────────────────────────────────────

export const watchlistStocks = pgTable('watchlist_stocks', {
    watchlistId: integer('watchlist_id')
        .notNull()
        .references(() => watchlists.watchlistId, { onDelete: 'cascade' }),
    stockId: integer('stock_id')
        .notNull()
        .references(() => stocks.stockId, { onDelete: 'cascade' }),
    addedAt: timestamp('added_at').defaultNow().notNull(),
}, (t) => ({
    pk: primaryKey({ columns: [t.watchlistId, t.stockId] }),
}));

export const watchlistStocksRelations = relations(watchlistStocks, ({ one }) => ({
    watchlist: one(watchlists, { fields: [watchlistStocks.watchlistId], references: [watchlists.watchlistId] }),
    stock: one(stocks, { fields: [watchlistStocks.stockId], references: [stocks.stockId] }),
}));
