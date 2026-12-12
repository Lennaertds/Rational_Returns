import { Injectable } from '@nestjs/common';
import { isNull, isNotNull, eq } from 'drizzle-orm';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { shockEvents } from '../drizzle/schema';

export type ShockEventRow = typeof shockEvents.$inferSelect;

@Injectable()
export class ShockEventsRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) {}

    async findActive(): Promise<ShockEventRow[]> {
        return this.db.query.shockEvents.findMany({
            where: isNull(shockEvents.resolvedAt),
            orderBy: (t, { desc }) => [desc(t.detectedAt)],
        });
    }

    async findAll(): Promise<ShockEventRow[]> {
        return this.db.query.shockEvents.findMany({
            orderBy: (t, { desc }) => [desc(t.detectedAt)],
        });
    }

    async findById(eventId: number): Promise<ShockEventRow | undefined> {
        return this.db.query.shockEvents.findFirst({
            where: eq(shockEvents.eventId, eventId),
        });
    }

    async insert(data: {
        ticker?: string;
        severity: ShockEventRow['severity'];
        description: string;
        source?: string;
    }): Promise<ShockEventRow> {
        const [event] = await this.db.insert(shockEvents).values({
            ticker: data.ticker ?? null,
            severity: data.severity,
            description: data.description,
            source: data.source ?? 'python-ai',
        }).returning();
        return event;
    }

    async resolve(eventId: number): Promise<ShockEventRow | undefined> {
        const [updated] = await this.db.update(shockEvents)
            .set({ resolvedAt: new Date() })
            .where(eq(shockEvents.eventId, eventId))
            .returning();
        return updated;
    }
}
