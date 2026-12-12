import { Injectable } from '@nestjs/common';
import { eq, desc } from 'drizzle-orm';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { portfolioSnapshots } from '../drizzle/schema';

export type PortfolioSnapshotRow = typeof portfolioSnapshots.$inferSelect;

@Injectable()
export class PortfolioSnapshotRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) {}

    async findByPortfolio(portfolioId: number): Promise<PortfolioSnapshotRow[]> {
        return this.db.query.portfolioSnapshots.findMany({
            where: eq(portfolioSnapshots.portfolioId, portfolioId),
            orderBy: (t, { asc }) => [asc(t.snapshotDate)],
        });
    }

    async findLatest(portfolioId: number): Promise<PortfolioSnapshotRow | undefined> {
        return this.db.query.portfolioSnapshots.findFirst({
            where: eq(portfolioSnapshots.portfolioId, portfolioId),
            orderBy: (t, { desc }) => [desc(t.snapshotDate)],
        });
    }

    async insert(data: {
        portfolioId: number;
        snapshotDate: string;
        totalValueCents: number;
        cashBalanceCents: number;
        investedValueCents: number;
        totalPnLCents: number;
    }): Promise<PortfolioSnapshotRow> {
        const [snapshot] = await this.db.insert(portfolioSnapshots).values(data).returning();
        return snapshot;
    }
}
