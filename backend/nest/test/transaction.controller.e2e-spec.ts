// test/transaction.controller.e2e-spec.ts

import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DatabaseProvider, DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { seedStocks } from './seeds/stocks';
import { seedPortfolios } from './seeds/portfolios';
import { clearTransactions } from './seeds/transactions';
import { login } from './helpers/login';

describe('TransactionController (Integration)', () => {
    let app: INestApplication;
    let drizzle: DatabaseProvider;
    let userToken: string;

    beforeAll(async () => {
        app = await createTestApp();
        drizzle = app.get(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        const { sql } = require('drizzle-orm');
        await drizzle.execute(sql`TRUNCATE TABLE users, stocks, portfolios, transactions RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        await seedStocks(drizzle);
        await seedPortfolios(drizzle);
        
        userToken = await login(
            app, 
            process.env.SEED_USER_EMAIL, 
            process.env.SEED_USER_PASSWORD
        );
    });

    describe('POST /api/transactions', () => {
        it('should execute a BUY transaction and update portfolio balance', async () => {
            const portfolioRes = await request(app.getHttpServer())
                .get('/api/portfolios')
                .auth(userToken, { type: 'bearer' });
            
            const stockRes = await request(app.getHttpServer())
                .get('/api/stocks')
                .auth(userToken, { type: 'bearer' });

            const portfolio = portfolioRes.body.items[0];
            const stock = stockRes.body.items[0];
            
            const initialBalance = portfolio.currentBalance; 
            const stockPrice = stock.currentPrice || stock.price; 
            const quantity = 2;
            const totalPrice = stockPrice * quantity; 

            // console.log('--- 🔍 DEBUG TRANSactie ---');
            // console.log('Begin Balans:', initialBalance);
            // console.log('Stock Prijs:', stockPrice);
            // console.log('Verwachte aftrek:', totalPrice);
            // console.log('---------------------------');

            const res = await request(app.getHttpServer())
                .post('/api/transactions')
                .auth(userToken, { type: 'bearer' })
                .send({
                    type: 'BUY',
                    quantity: quantity,
                    stockId: stock.stockId,
                    portfolioId: portfolio.portfolioId,
                    priceAtExecution: stockPrice 
                });

            expect(res.statusCode).toBe(HttpStatus.CREATED);

            const updatedPortfolioRes = await request(app.getHttpServer())
                .get(`/api/portfolios/${portfolio.portfolioId}`)
                .auth(userToken, { type: 'bearer' });

            const newBalance = updatedPortfolioRes.body.currentBalance;
            // console.log('Nieuwe Balans na API call:', newBalance);

            const expectedBalance = initialBalance - totalPrice;
            expect(newBalance).toBeCloseTo(expectedBalance, 2);
        }); 

        it('should return 400 if balance is insufficient', async () => {
            const stockRes = await request(app.getHttpServer()).get('/api/stocks').auth(userToken, { type: 'bearer' });
            const portfolioRes = await request(app.getHttpServer()).get('/api/portfolios').auth(userToken, { type: 'bearer' });

            const stock = stockRes.body.items[0];
            const portfolio = portfolioRes.body.items[0];

            await request(app.getHttpServer())
                .post('/api/transactions')
                .auth(userToken, { type: 'bearer' })
                .send({
                    type: 'BUY',
                    quantity: 9999999, 
                    stockId: stock.stockId,
                    portfolioId: portfolio.portfolioId,
                    priceAtExecution: stock.currentPrice || stock.price
                })
                .expect(HttpStatus.BAD_REQUEST); 
        });
    });

    describe('GET /api/transactions/:id', () => {
        it('should return 404 for a non-existent transaction', async () => {
            await request(app.getHttpServer())
                .get('/api/transactions/99999')
                .auth(userToken, { type: 'bearer' })
                .expect(HttpStatus.NOT_FOUND);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});