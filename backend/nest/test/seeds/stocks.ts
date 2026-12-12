// test/seeds/stocks.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { stocks } from '../../src/drizzle/schema';
import { SEED_STOCKS } from '../../src/drizzle/seed-data';

export const STOCKS_SEED = SEED_STOCKS.map((s) => ({
    ticker: s.ticker,
    name: s.name,
    currentPrice: s.currentPrice,
    industry: s.industry,
}));

export async function seedStocks(drizzle: DatabaseProvider) {
    await drizzle
        .insert(stocks)
        .values(STOCKS_SEED)
        .onConflictDoNothing();
}

export async function clearStocks(drizzle: DatabaseProvider) {
    await drizzle.delete(stocks);
}