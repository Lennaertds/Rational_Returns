import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { reasoningLogs } from '../drizzle/schema';

export type ReasoningLogRow = typeof reasoningLogs.$inferSelect;

@Injectable()
export class ReasoningRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) {}

    async findAll(): Promise<ReasoningLogRow[]> {
        return this.db.query.reasoningLogs.findMany({
            orderBy: (t, { desc }) => [desc(t.createdAt)],
        });
    }

    async findByBot(botId: number): Promise<ReasoningLogRow[]> {
        return this.db.query.reasoningLogs.findMany({
            where: eq(reasoningLogs.botId, botId),
            orderBy: (t, { desc }) => [desc(t.createdAt)],
        });
    }

    async findByTicker(ticker: string): Promise<ReasoningLogRow[]> {
        return this.db.query.reasoningLogs.findMany({
            where: eq(reasoningLogs.ticker, ticker.toUpperCase()),
            orderBy: (t, { desc }) => [desc(t.createdAt)],
        });
    }

    async findById(logId: number): Promise<ReasoningLogRow | undefined> {
        return this.db.query.reasoningLogs.findFirst({
            where: eq(reasoningLogs.logId, logId),
        });
    }

    async insert(data: {
        botId: number;
        ticker: string;
        decision: ReasoningLogRow['decision'];
        justification: string;
        sentimentScore: number;
        confidenceScore: number;
    }): Promise<ReasoningLogRow> {
        const [log] = await this.db.insert(reasoningLogs).values({
            ...data,
            ticker: data.ticker.toUpperCase(),
        }).returning();
        return log;
    }
}
