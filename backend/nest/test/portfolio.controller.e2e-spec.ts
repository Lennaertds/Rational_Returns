import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { seedPortfolios } from './seeds/portfolios';
import { login } from './helpers/login';

describe('PortfolioController (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        const { sql } = require('drizzle-orm');
        await drizzle.execute(sql`TRUNCATE TABLE users, portfolios, bots, stocks, transactions RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        await seedPortfolios(drizzle); 
        userToken = await login(app); 
    });

    describe('GET /api/portfolios', () => {
        it('should return all portfolios for the authenticated user', async () => {
            const response = await request(app.getHttpServer())
                .get('/api/portfolios')
                .auth(userToken, { type: 'bearer' }); 

            expect(response.statusCode).toBe(HttpStatus.OK);
            const items = response.body.items || response.body;
            expect(items.length).toBeGreaterThan(0);
        });
    });

    describe('POST /api/portfolios', () => {
        it('should create a new portfolio', async () => {
            const newPortfolioData = { 
                name: 'Debug Portfolio ' + Math.random(),
            };

            const response = await request(app.getHttpServer())
                .post('/api/portfolios')
                .auth(userToken, { type: 'bearer' })
                .send(newPortfolioData);

            expect(response.statusCode).toBe(HttpStatus.CREATED);
            expect(response.body).toHaveProperty('portfolioId');
            expect(response.body.name).toBe(newPortfolioData.name);
        });
    });

    describe('GET /api/portfolios/:id', () => {
        it('should return a specific portfolio', async () => {
            const response = await request(app.getHttpServer())
                .get('/api/portfolios/1') 
                .auth(userToken, { type: 'bearer' });

            expect(response.statusCode).toBe(HttpStatus.OK);
            expect(response.body.portfolioId).toBe(1);
        });

        it('should return 404 if the portfolio does not exist', async () => {
            const response = await request(app.getHttpServer())
                .get('/api/portfolios/9999')
                .auth(userToken, { type: 'bearer' });

            expect(response.statusCode).toBe(HttpStatus.NOT_FOUND);
        });
    });

    describe('DELETE /api/portfolios/:id', () => {
        it('should delete a portfolio', async () => {
            const response = await request(app.getHttpServer())
                .delete('/api/portfolios/1')
                .auth(userToken, { type: 'bearer' });

            expect(response.statusCode).toBe(HttpStatus.NO_CONTENT);
        });

        it('should return 401 when trying to delete without token', async () => {
            const response = await request(app.getHttpServer())
                .delete('/api/portfolios/1');

            expect(response.statusCode).toBe(HttpStatus.UNAUTHORIZED);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});