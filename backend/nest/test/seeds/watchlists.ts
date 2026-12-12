// test/seeds/watchlists.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { watchlists, watchlistStocks } from '../../src/drizzle/schema';

export async function seedWatchlist(drizzle: DatabaseProvider) {
    const [inserted] = await drizzle.insert(watchlists).values({
        watchlistId: 1,
        userId: 1,
        name: 'Test Watchlist',
    }).onConflictDoNothing().returning();

    if (inserted) {
        await drizzle.insert(watchlistStocks).values({
            watchlistId: inserted.watchlistId,
            stockId: 1,
        }).onConflictDoNothing();
    }
}

export async function clearWatchlist(drizzle: DatabaseProvider) {
    await drizzle.delete(watchlistStocks);
    await drizzle.delete(watchlists);
}