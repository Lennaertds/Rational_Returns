// src/portfolio/portfolio.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { portfolios } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

export type PortfolioRow = typeof portfolios.$inferSelect;

@Injectable()
export class PortfolioRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async findById(id: number): Promise<PortfolioRow & { user: any } | undefined> {
        return this.db.query.portfolios.findFirst({
            where: eq(portfolios.portfolioId, id),
            with: { user: true },
        }) as any;
    }

    async findAll(): Promise<(PortfolioRow & { user: any })[]> {
        return this.db.query.portfolios.findMany({
            with: { user: true },
        }) as any;
    }

    async findAllByUser(userId: number): Promise<(PortfolioRow & { user: any })[]> {
        return this.db.query.portfolios.findMany({
            where: eq(portfolios.userId, userId),
            with: { user: true },
        }) as any;
    }

    async insert(data: {
        userId: number;
        name: string;
        currentBalance: number;
    }): Promise<PortfolioRow> {
        const [portfolio] = await this.db.insert(portfolios).values(data).returning();
        return portfolio;
    }

    async update(id: number, data: Partial<Pick<PortfolioRow, 'name'>>): Promise<PortfolioRow | undefined> {
        const [updated] = await this.db.update(portfolios)
            .set(data)
            .where(eq(portfolios.portfolioId, id))
            .returning();
        return updated;
    }

    async updateBalance(id: number, newBalance: number): Promise<void> {
        await this.db.update(portfolios)
            .set({ currentBalance: newBalance })
            .where(eq(portfolios.portfolioId, id));
    }

    async delete(id: number): Promise<boolean> {
        const result = await this.db.delete(portfolios)
            .where(eq(portfolios.portfolioId, id))
            .returning({ id: portfolios.portfolioId });
        return result.length > 0;
    }
}
