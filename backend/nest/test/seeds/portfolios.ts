// test/seeds/portfolios.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { portfolios } from '../../src/drizzle/schema';
import { SEED_PORTFOLIOS } from '../../src/drizzle/seed-data';

export const PORTFOLIOS_SEED = SEED_PORTFOLIOS.map((p, index) => ({
    name: p.name,
    userId: 1,
    currentBalance: p.currentBalance || 0,
}));

export async function seedPortfolios(drizzle: DatabaseProvider) {
    await drizzle
        .insert(portfolios)
        .values(PORTFOLIOS_SEED)
}

export async function clearPortfolios(drizzle: DatabaseProvider) {
    await drizzle.delete(portfolios);
}