// test/bot.controller.e2e-spec.ts

import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { seedBots } from './seeds/bots';
import { login } from './helpers/login';
import { seedPortfolios } from './seeds/portfolios';

describe('BotController (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        const { sql } = require('drizzle-orm');
        await drizzle.execute(sql`TRUNCATE TABLE users, bots, portfolios, stocks, transactions RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        await seedPortfolios(drizzle); 
        
        userToken = await login(
            app, 
            process.env.SEED_USER_EMAIL, 
            process.env.SEED_USER_PASSWORD
        );
    });

    describe('POST /api/bots', () => {
        it('should create a new trading bot', async () => {
            const createBotDto = { 
                name: 'BrandNewBot', 
                strategyType: 'RSI',
                portfolioId: 1 
            };

            const res = await request(app.getHttpServer())
                .post('/api/bots')
                .auth(userToken, { type: 'bearer' })
                .send(createBotDto);

            expect(res.statusCode).toBe(HttpStatus.CREATED);
            expect(res.body.name).toBe('BrandNewBot');
        });
    });

    describe('GET /api/bots', () => {
        it('should return all bots for the user', async () => {
            await seedBots(drizzle);

            const res = await request(app.getHttpServer())
                .get('/api/bots')
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(Array.isArray(res.body)).toBe(true);
            expect(res.body.length).toBeGreaterThan(0);
        });
    });

    describe('GET /api/bots/:id', () => {
        it('should return a specific bot', async () => {
            await seedBots(drizzle); 

            const res = await request(app.getHttpServer())
                .get('/api/bots/1') 
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(Number(res.body.botId)).toBe(1);
        });
    });

    describe('PUT /api/bots/:id', () => {
        it('should update bot settings', async () => {
            await seedBots(drizzle); 

            const updateDto = { strategyType: 'MEAN_REVERSION', isActive: false };
            const res = await request(app.getHttpServer())
                .put('/api/bots/1')
                .auth(userToken, { type: 'bearer' })
                .send(updateDto);

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.strategyType).toBe('MEAN_REVERSION');
        });
    });

    describe('DELETE /api/bots/:id', () => {
        it('should delete a bot', async () => {
            await seedBots(drizzle); 

            await request(app.getHttpServer())
                .delete('/api/bots/1') 
                .auth(userToken, { type: 'bearer' })
                .expect(HttpStatus.NO_CONTENT);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});