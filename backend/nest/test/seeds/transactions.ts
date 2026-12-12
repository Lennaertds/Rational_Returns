// test/seeds/transactions.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { transactions } from '../../src/drizzle/schema';
import { SEED_TRANSACTIONS } from '../../src/drizzle/seed-data';

export const TRANSACTIONS_SEED = [
    {
        transactionId: 1,
        portfolioId: 1,
        stockId: 1,
        type: 'BUY',
        quantity: 5,         
        priceAtExecution: 42000, 
    }
];

export async function seedTransactions(drizzle: DatabaseProvider) {
    if (!TRANSACTIONS_SEED.length) {
        console.warn("Waarschuwing: TRANSACTIONS_SEED is leeg!");
        return;
    }

    await drizzle
        .insert(transactions)
        .values(TRANSACTIONS_SEED)
        .onConflictDoNothing();
}

export async function clearTransactions(drizzle: DatabaseProvider) {
    await drizzle.delete(transactions);
}