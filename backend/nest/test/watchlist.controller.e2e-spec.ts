// test/watchlist.controller.e2e-spec.ts
import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { seedStocks } from './seeds/stocks';
import { seedWatchlist } from './seeds/watchlists';
import { login } from './helpers/login';
import { sql } from 'drizzle-orm';

describe('WatchlistController (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        await drizzle.execute(sql`TRUNCATE TABLE users, stocks, watchlists, watchlist_stocks, portfolios, bots, transactions RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        await seedStocks(drizzle);
        await seedWatchlist(drizzle);
        userToken = await login(app);
    });

    describe('GET /api/watchlists/:id/stocks', () => {
        it('should return all real stocks linked to a watchlist in the DB', async () => {
            const watchlistId = 1; 
            const res = await request(app.getHttpServer())
                .get(`/api/watchlists/${watchlistId}/stocks`)
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body).toHaveProperty('items');
        });
    });

    describe('POST /api/watchlists/:id/stocks/:stockId', () => {
        it('should create a real junction record between watchlist and stock', async () => {
            const watchlistId = 1;
            const stockId = 2; 
            
            const res = await request(app.getHttpServer())
                .post(`/api/watchlists/${watchlistId}/stocks/${stockId}`)
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.CREATED);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});