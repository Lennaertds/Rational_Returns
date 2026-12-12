// src/watchlist/watchlist.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { watchlists, watchlistStocks, stocks } from '../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export type WatchlistInsertData = {
    userId: number;
    name: string;
    description?: string;
};

export type WatchlistRow = typeof watchlists.$inferSelect;

@Injectable()
export class WatchlistRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async findAllByUser(userId: number): Promise<WatchlistRow[]> {
        return this.db.query.watchlists.findMany({
            where: eq(watchlists.userId, userId),
        });
    }

    async findById(id: number): Promise<WatchlistRow | undefined> {
        return this.db.query.watchlists.findFirst({
            where: eq(watchlists.watchlistId, id),
        });
    }

    async findByIdAndUser(id: number, userId: number): Promise<WatchlistRow | undefined> {
        return this.db.query.watchlists.findFirst({
            where: and(eq(watchlists.watchlistId, id), eq(watchlists.userId, userId)),
        });
    }

    async findStocksInList(watchlistId: number): Promise<any[]> {
        return this.db.query.watchlistStocks.findMany({
            where: eq(watchlistStocks.watchlistId, watchlistId),
            with: { stock: true },
        });
    }

    async findStockInList(watchlistId: number, stockId: number): Promise<any> {
        return this.db.query.stocks.findFirst({
            where: eq(stocks.stockId, stockId),
        });
    }

    async addStock(watchlistId: number, stockId: number): Promise<typeof watchlistStocks.$inferSelect | undefined> {
        const [record] = await this.db.insert(watchlistStocks)
            .values({ watchlistId, stockId, addedAt: new Date() })
            .onConflictDoNothing()
            .returning();
        return record;
    }

    async removeStock(watchlistId: number, stockId: number): Promise<boolean> {
        const result = await this.db.delete(watchlistStocks)
            .where(and(
                eq(watchlistStocks.watchlistId, watchlistId),
                eq(watchlistStocks.stockId, stockId),
            ))
            .returning();
        return result.length > 0;
    }

    async insert(data: WatchlistInsertData): Promise<WatchlistRow> {
        const [watchlist] = await this.db.insert(watchlists)
            .values({ ...data, createdAt: new Date() })
            .returning();
        return watchlist;
    }

    async update(id: number, userId: number, data: Partial<Pick<WatchlistRow, 'name' | 'description'>>): Promise<WatchlistRow | undefined> {
        const [updated] = await this.db.update(watchlists)
            .set(data)
            .where(and(eq(watchlists.watchlistId, id), eq(watchlists.userId, userId)))
            .returning();
        return updated;
    }

    async delete(id: number, userId: number): Promise<boolean> {
        const result = await this.db.delete(watchlists)
            .where(and(eq(watchlists.watchlistId, id), eq(watchlists.userId, userId)))
            .returning({ id: watchlists.watchlistId });
        return result.length > 0;
    }
}
