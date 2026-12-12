// test/seeds/bots.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { bots, portfolios } from '../../src/drizzle/schema';
import { eq } from 'drizzle-orm';

export const BOTS_SEED = [
    {
        botId: 1,
        userId: 1,
        name: 'Test Bot Alpha',
        strategyType: 'MEAN_REVERSION',
        isActive: true,
    }
];

export async function seedBots(drizzle: DatabaseProvider) {
    await drizzle.insert(bots).values(BOTS_SEED).onConflictDoNothing();
    await drizzle.update(portfolios)
        .set({ botId: 1 })
        .where(eq(portfolios.portfolioId, 1));
}

export async function clearBots(drizzle: DatabaseProvider) {
    await drizzle.update(portfolios).set({ botId: null });
    await drizzle.delete(bots);
}