// test/watchlist_stock.controller.e2e-spec.ts
import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { seedStocks } from './seeds/stocks';
import { seedWatchlist } from './seeds/watchlists';
import { login } from './helpers/login';
import { sql } from 'drizzle-orm';

describe('WatchlistController — stock sub-resource (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        await drizzle.execute(sql`TRUNCATE TABLE users, stocks, watchlists, watchlist_stocks RESTART IDENTITY CASCADE`);
        
        await seedUsers(app, drizzle);
        await seedStocks(drizzle);
        await seedWatchlist(drizzle); 
        userToken = await login(app);
    });

    describe('POST /api/watchlists/:id/stocks/:stockId', () => {
        it('should add a stock to a watchlist', async () => {
            const watchlistId = 1;
            const stockId = 2; 

            const res = await request(app.getHttpServer())
                .post(`/api/watchlists/${watchlistId}/stocks/${stockId}`)
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.CREATED);
            expect(res.body.stockId).toBe(stockId);
        });
    });

    describe('DELETE /api/watchlists/:id/stocks/:stockId', () => {
        it('should remove a stock from a watchlist', async () => {
            const watchlistId = 1;
            const stockId = 1; 

            await request(app.getHttpServer())
                .delete(`/api/watchlists/${watchlistId}/stocks/${stockId}`)
                .auth(userToken, { type: 'bearer' })
                .expect(HttpStatus.NO_CONTENT);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});