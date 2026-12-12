// src/portfolio/position.repository.ts
//
// Beheert de `positions` tabel — actuele openstaande posities per portfolio.
// Wordt bijgehouden na elke BUY/SELL in TransactionService.
// Gebruikt door PortfolioController (GET /portfolios/:id/positions) en PortfolioScheduler.

import { Injectable } from '@nestjs/common';
import { eq, and } from 'drizzle-orm';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { positions, stocks } from '../drizzle/schema';

export type PositionRow = typeof positions.$inferSelect;
export type PositionWithStock = PositionRow & {
    stock: typeof stocks.$inferSelect;
    unrealizedPnLCents: number;
    unrealizedPnLPct: number;
};

@Injectable()
export class PositionRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) {}

    async findByPortfolioWithStock(portfolioId: number): Promise<PositionWithStock[]> {
        const rows = await this.db.query.positions.findMany({
            where: eq(positions.portfolioId, portfolioId),
            with: { stock: true },
            orderBy: (t, { asc }) => [asc(t.updatedAt)],
        });

        return rows.map(row => {
            const marketValueCents = row.quantity * row.stock.currentPrice;
            const unrealizedPnLCents = marketValueCents - row.totalCostCents;
            const unrealizedPnLPct = row.totalCostCents > 0
                ? (unrealizedPnLCents / row.totalCostCents) * 100
                : 0;
            return { ...row, unrealizedPnLCents, unrealizedPnLPct };
        });
    }

    async findByPortfolio(portfolioId: number): Promise<PositionRow[]> {
        return this.db.query.positions.findMany({
            where: eq(positions.portfolioId, portfolioId),
        });
    }

    async findOne(portfolioId: number, stockId: number): Promise<PositionRow | undefined> {
        return this.db.query.positions.findFirst({
            where: and(
                eq(positions.portfolioId, portfolioId),
                eq(positions.stockId, stockId),
            ),
        });
    }

    // ── Positie bijwerken na een BUY ────────────────────────────────────────────
    // Gewogen gemiddelde aankoopprijs herbereken bij bijkoop.
    async applyBuy(
        portfolioId: number,
        stockId: number,
        quantity: number,
        priceCents: number,
    ): Promise<void> {
        const existing = await this.findOne(portfolioId, stockId);

        if (!existing) {
            await this.db.insert(positions).values({
                portfolioId,
                stockId,
                quantity,
                avgEntryPriceCents: priceCents,
                totalCostCents: quantity * priceCents,
            });
            return;
        }

        const newTotalQty = existing.quantity + quantity;
        const newTotalCost = existing.totalCostCents + quantity * priceCents;
        const newAvgEntry = Math.round(newTotalCost / newTotalQty);

        await this.db.update(positions)
            .set({
                quantity: newTotalQty,
                avgEntryPriceCents: newAvgEntry,
                totalCostCents: newTotalCost,
                updatedAt: new Date(),
            })
            .where(and(
                eq(positions.portfolioId, portfolioId),
                eq(positions.stockId, stockId),
            ));
    }

    // ── Positie bijwerken na een SELL ───────────────────────────────────────────
    // Geeft de gerealiseerde P&L terug voor opslag in `transactions.realizedPnLCents`.
    async applySell(
        portfolioId: number,
        stockId: number,
        quantity: number,
    ): Promise<number> {
        const existing = await this.findOne(portfolioId, stockId);
        if (!existing) return 0;

        const realizedPnLCents = (existing.avgEntryPriceCents > 0)
            ? 0 // wordt berekend via priceAtExecution in TransactionService
            : 0;

        const newQty = existing.quantity - quantity;

        if (newQty <= 0) {
            await this.db.delete(positions)
                .where(and(
                    eq(positions.portfolioId, portfolioId),
                    eq(positions.stockId, stockId),
                ));
        } else {
            const newTotalCost = Math.round((existing.totalCostCents / existing.quantity) * newQty);
            await this.db.update(positions)
                .set({
                    quantity: newQty,
                    totalCostCents: newTotalCost,
                    updatedAt: new Date(),
                })
                .where(and(
                    eq(positions.portfolioId, portfolioId),
                    eq(positions.stockId, stockId),
                ));
        }

        return realizedPnLCents;
    }
}
