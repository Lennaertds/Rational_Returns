// test/stock.controller.e2e-spec.ts

import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers, clearUsers } from './seeds/users';
import { seedStocks, clearStocks } from './seeds/stocks';
import { login, loginAdmin } from './helpers/login';

describe('StockController (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;
    let adminToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        const { sql } = require('drizzle-orm');
        await drizzle.execute(sql`TRUNCATE TABLE users, stocks, portfolios, transactions RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        await seedStocks(drizzle); 
        try {
            userToken = await login(app, process.env.SEED_USER_EMAIL, process.env.SEED_USER_PASSWORD);
            adminToken = await loginAdmin(app);
        } catch (err) {
            console.error('❌ Login gefaald in beforeEach:', err.message);
            throw err;
        }
    });

    describe('GET /api/stocks', () => {
        it('should return a list of stocks', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/stocks')
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            const items = res.body.items || res.body;
            expect(items.length).toBeGreaterThan(0);
        });
    });

    describe('POST /api/stocks', () => {
        it('should create a new stock as admin', async () => {
            const createDto = { 
                ticker: 'NVDA', 
                name: 'NVIDIA Corp', 
                currentPrice: 450.55, 
                industry: 'Tech' 
            };

            const res = await request(app.getHttpServer())
                .post('/api/stocks')
                .auth(adminToken, { type: 'bearer' })
                .send(createDto);

            expect(res.statusCode).toBe(HttpStatus.CREATED);
            expect(res.body.ticker).toBe('NVDA');
        });

        it('should return 403 when a regular user tries to create a stock', async () => {
            const res = await request(app.getHttpServer())
                .post('/api/stocks')
                .auth(userToken, { type: 'bearer' })
                .send({ ticker: 'NVDA', name: 'NVIDIA Corp', currentPrice: 450.55, industry: 'Tech' });

            expect(res.statusCode).toBe(HttpStatus.FORBIDDEN);
        });

        it('should return 409 when creating a duplicate ticker', async () => {
            const duplicateDto = { 
                ticker: 'AAPL', 
                name: 'Apple Again', 
                currentPrice: 100, 
                industry: 'Tech' 
            };

            const res = await request(app.getHttpServer())
                .post('/api/stocks')
                .auth(adminToken, { type: 'bearer' })
                .send(duplicateDto);

            expect(res.statusCode).toBe(HttpStatus.CONFLICT);
            expect(res.body.message).toContain('AAPL'); 
        });
    });

    describe('GET /api/stocks/:id', () => {
        it('should return a stock by ID', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/stocks/1')
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.stockId).toBe(1);
            expect(res.body.ticker).toBeDefined();
        });

        it('should return 404 for a non-existent stock ID', async () => {
            await request(app.getHttpServer())
                .get('/api/stocks/99999')
                .auth(userToken, { type: 'bearer' })
                .expect(HttpStatus.NOT_FOUND);
        });

        it('should return 401 when not authenticated', async () => {
            await request(app.getHttpServer())
                .get('/api/stocks/1')
                .expect(HttpStatus.UNAUTHORIZED);
        });
    });

    describe('PUT /api/stocks/:id', () => {
        it('should update a stock as admin', async () => {
            const res = await request(app.getHttpServer())
                .put('/api/stocks/1')
                .auth(adminToken, { type: 'bearer' })
                .send({ name: 'Updated Microsoft' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.name).toBe('Updated Microsoft');
        });

        it('should return 403 when a regular user tries to update a stock', async () => {
            const res = await request(app.getHttpServer())
                .put('/api/stocks/1')
                .auth(userToken, { type: 'bearer' })
                .send({ name: 'Should Fail' });

            expect(res.statusCode).toBe(HttpStatus.FORBIDDEN);
        });

        it('should return 404 when updating a non-existent stock', async () => {
            const res = await request(app.getHttpServer())
                .put('/api/stocks/99999')
                .auth(adminToken, { type: 'bearer' })
                .send({ name: 'Ghost Stock' });

            expect(res.statusCode).toBe(HttpStatus.NOT_FOUND);
        });
    });

    describe('DELETE /api/stocks/:id', () => {
        it('should delete a stock from the database as admin', async () => {
            const tempStock = await request(app.getHttpServer())
                .post('/api/stocks')
                .auth(adminToken, { type: 'bearer' })
                .send({ 
                    ticker: 'TEMP', 
                    name: 'Temporary', 
                    currentPrice: 1000, 
                    industry: 'Test' 
                });

            const stockId = tempStock.body.stockId || tempStock.body.id;
            expect(stockId).toBeDefined();

            await request(app.getHttpServer())
                .delete(`/api/stocks/${stockId}`)
                .auth(adminToken, { type: 'bearer' })
                .expect(HttpStatus.NO_CONTENT);
        });
    });

    afterAll(async () => {
        await clearStocks(drizzle);
        await clearUsers(drizzle);
        await app.close();
    });
});