// src/drizzle/seed.ts

import * as dotenv from 'dotenv';
dotenv.config();
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { AuthService } from '../auth/auth.service';
import { DatabaseProvider, DrizzleAsyncProvider } from './drizzle.provider';
import { eq, sql } from 'drizzle-orm';
import { users, stocks, portfolios, transactions, bots, watchlists, watchlistStocks } from './schema';
import { 
    SEED_USERS, 
    SEED_STOCKS, 
    SEED_BOTS, 
    SEED_PORTFOLIOS, 
    SEED_WATCHLISTS, 
    SEED_TRANSACTIONS 
} from './seed-data';

async function bootstrap() {
    const logger = new Logger('SeedScript');
    logger.log('--- 🚀 Starting Seeding Process ---');

    let app;
    try {
        app = await NestFactory.createApplicationContext(AppModule);
    } catch (err) {
        logger.error('❌ Failed to create NestJS context.');
        throw err;
    }

    try {
        const authService = app.get(AuthService);
        const db: DatabaseProvider = app.get(DrizzleAsyncProvider);

        // 1. OPRUIMEN (In omgekeerde volgorde van relaties)
        logger.log('🧹 1/5: Cleaning existing data...');
        await db.delete(watchlistStocks);
        await db.delete(watchlists);
        await db.delete(transactions);
        await db.delete(portfolios);
        await db.delete(bots);
        await db.delete(stocks);
        await db.delete(users);

        // 2. SEED STOCKS
        logger.log('🌱 2/5: Seeding stocks...');
        const insertedStocks = await db.insert(stocks).values(SEED_STOCKS).returning();
        const stockMap = new Map(insertedStocks.map(s => [s.ticker, s.stockId]));
        logger.log(`✅ Inserted ${insertedStocks.length} stocks.`);

        // 🌱 3/5: Seeding users 
        logger.log('🌱 3/5: Seeding users...');
        const userMap = new Map<string, number>();

        for (const seedUser of SEED_USERS) {
            const password = seedUser.email === process.env.SEED_ADMIN_EMAIL
                ? process.env.SEED_ADMIN_PASSWORD
                : process.env.SEED_USER_PASSWORD;

            const { user } = await authService.register({
                firstName: seedUser.firstName,
                lastName: seedUser.lastName,
                email: seedUser.email,
                password: password,
                roles: seedUser.roles as any,
            });

            if (seedUser.avatarUrl) {
                await db.update(users).set({ avatarUrl: seedUser.avatarUrl }).where(eq(users.userId, user.userId));
            }

            userMap.set(user.email, user.userId);
        }
        logger.log(`✅ Inserted ${userMap.size} users.`);

        // 4. SEED BOTS & WATCHLISTS (Gekoppeld aan User)
        logger.log('🌱 4/5: Seeding bots and watchlists...');
        const botMap = new Map<string, number>(); // name -> botId

        for (const seedBot of SEED_BOTS) {
            const userId = userMap.get(seedBot.userEmail);
            if (userId) {
                const [insertedBot] = await db.insert(bots).values({
                    name: seedBot.name,
                    strategyType: seedBot.strategyType,
                    isActive: true,
                    userId: userId,
                }).returning();
                botMap.set(insertedBot.name, insertedBot.botId);
            }
        }

        for (const seedW of SEED_WATCHLISTS) {
            const userId = userMap.get(seedW.userEmail);
            if (userId) {
                const [insertedW] = await db.insert(watchlists).values({
                    name: seedW.name,
                    description: seedW.description,
                    userId: userId,
                }).returning();

                // Koppel de stocks aan de watchlist
                for (const ticker of seedW.stockTickers) {
                    const stockId = stockMap.get(ticker);
                    if (stockId) {
                        await db.insert(watchlistStocks).values({
                            watchlistId: insertedW.watchlistId,
                            stockId: stockId,
                        });
                    }
                }
            }
        }

        // 5. SEED PORTFOLIOS & TRANSACTIONS
        logger.log('🌱 5/5: Seeding portfolios and transactions...');
        const portfolioMap = new Map<string, number>(); // name -> portfolioId

        for (const seedP of SEED_PORTFOLIOS) {
            const userId = userMap.get(seedP.userEmail);
            const botId = seedP.botName ? botMap.get(seedP.botName) : null;

            if (userId) {
                const [insertedP] = await db.insert(portfolios).values({
                    name: seedP.name,
                    userId: userId,
                    botId: botId,
                    currentBalance: seedP.currentBalance,
                }).returning();
                portfolioMap.set(insertedP.name, insertedP.portfolioId);
            }
        }

        for (const seedT of SEED_TRANSACTIONS) {
            const portfolioId = portfolioMap.get(seedT.portfolioName);
            const stockId = stockMap.get(seedT.stockTicker);

            if (portfolioId && stockId) {
                await db.insert(transactions).values({
                    portfolioId: portfolioId,
                    stockId: stockId,
                    type: seedT.type,
                    quantity: seedT.quantity,
                    priceAtExecution: seedT.priceAtExecution,
                });
            }
        }

        logger.log('--- ✨ Seeding Complete! ---');
    } catch (err) {
        logger.error('--- ❌ SEEDING PROCESS FAILED ---');
        console.error(err);
        process.exit(1);
    } finally {
        if (app) await app.close();
    }
}

bootstrap().catch((err) => {
    console.error('--- ❌ UNEXPECTED CRASH ---', err);
    process.exit(1);
});