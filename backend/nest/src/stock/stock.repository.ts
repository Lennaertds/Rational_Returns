// src/stock/stock.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { stocks } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

export type StockRow = typeof stocks.$inferSelect;

@Injectable()
export class StockRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async findAll(): Promise<StockRow[]> {
        const result = await this.db.query.stocks.findMany();
        return result as unknown as StockRow[];
    }

    async findById(id: number): Promise<StockRow | undefined> {
        const result = await this.db.query.stocks.findFirst({
            where: eq(stocks.stockId, id),
        });
        return result as unknown as StockRow | undefined;
    }

    async findByTicker(ticker: string): Promise<StockRow | undefined> {
        const result = await this.db.query.stocks.findFirst({
            where: eq(stocks.ticker, ticker),
        });
        return result as unknown as StockRow | undefined;
    }

    async insert(data: {
        ticker: string;
        name: string;
        sector?: string;
        exchange?: string;
        currentPrice: number;
    }): Promise<StockRow> {
        const [stock] = await this.db.insert(stocks).values(data).returning();
        return stock;
    }

    async update(id: number, data: Partial<Pick<StockRow, 'ticker' | 'name' | 'sector' | 'exchange' | 'currentPrice'>>): Promise<StockRow | undefined> {
        const [updated] = await this.db.update(stocks)
            .set(data)
            .where(eq(stocks.stockId, id))
            .returning();
        return updated;
    }

    async updatePrice(id: number, priceInCents: number): Promise<void> {
        await this.db.update(stocks)
            .set({ currentPrice: priceInCents })
            .where(eq(stocks.stockId, id));
    }

    async delete(id: number): Promise<boolean> {
        const result = await this.db.delete(stocks)
            .where(eq(stocks.stockId, id))
            .returning({ id: stocks.stockId });
        return result.length > 0;
    }
}
