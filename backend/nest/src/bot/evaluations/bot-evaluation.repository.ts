import { Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { InjectDrizzle, DatabaseProvider } from '../../drizzle/drizzle.provider';
import { botEvaluations } from '../../drizzle/schema';

export type BotEvaluationRow = typeof botEvaluations.$inferSelect;

@Injectable()
export class BotEvaluationRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) {}

    async findByBot(botId: number): Promise<BotEvaluationRow[]> {
        return this.db.query.botEvaluations.findMany({
            where: eq(botEvaluations.botId, botId),
            orderBy: (t, { desc }) => [desc(t.evaluatedAt)],
        });
    }

    async insert(data: {
        botId: number;
        ticker: string;
        outcome: BotEvaluationRow['outcome'];
        reasoningLogId?: number;
    }): Promise<BotEvaluationRow> {
        const [evaluation] = await this.db.insert(botEvaluations).values({
            ...data,
            ticker: data.ticker.toUpperCase(),
        }).returning();
        return evaluation;
    }
}
