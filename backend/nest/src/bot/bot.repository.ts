// src/bot/bot.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { bots, portfolios } from '../drizzle/schema';
import { eq, and } from 'drizzle-orm';

export type BotRow = typeof bots.$inferSelect;

@Injectable()
export class BotRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async findAllByUser(userId: number): Promise<(BotRow & { portfolio: any })[]> {
        return this.db.query.bots.findMany({
            where: eq(bots.userId, userId),
            with: { portfolio: true },
        }) as any;
    }

    async findById(botId: number): Promise<(BotRow & { portfolio: any }) | undefined> {
        return this.db.query.bots.findFirst({
            where: eq(bots.botId, botId),
            with: { portfolio: true },
        }) as any;
    }

    async findPortfolioByIdAndUser(portfolioId: number, userId: number): Promise<any> {
        return this.db.query.portfolios.findFirst({
            where: and(eq(portfolios.portfolioId, portfolioId), eq(portfolios.userId, userId)),
        });
    }

    async insert(data: {
        userId: number;
        name: string;
        strategyType: BotRow['strategyType'];
        isActive: boolean;
        config?: BotRow['config'];
        allocatedCapital?: number;
    }): Promise<BotRow> {
        const [bot] = await this.db.insert(bots).values(data).returning();
        return bot;
    }

    async updateLastEvaluated(botId: number): Promise<void> {
        await this.db.update(bots)
            .set({ lastEvaluatedAt: new Date() })
            .where(eq(bots.botId, botId));
    }

    async linkToPortfolio(portfolioId: number, botId: number): Promise<void> {
        await this.db.update(portfolios)
            .set({ botId })
            .where(eq(portfolios.portfolioId, portfolioId));
    }

    async unlinkFromPortfolios(botId: number): Promise<void> {
        await this.db.update(portfolios)
            .set({ botId: null })
            .where(eq(portfolios.botId, botId));
    }

    async update(id: number, data: Partial<Pick<BotRow, 'name' | 'strategyType' | 'isActive' | 'config' | 'allocatedCapital'>>): Promise<BotRow | undefined> {
        const [updated] = await this.db.update(bots)
            .set(data)
            .where(eq(bots.botId, id))
            .returning();
        return updated;
    }

    async delete(id: number): Promise<void> {
        await this.db.delete(bots).where(eq(bots.botId, id));
    }
}
