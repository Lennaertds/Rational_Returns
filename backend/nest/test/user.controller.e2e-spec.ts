// test/user.controller.e2e-spec.ts
import { INestApplication, HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { createTestApp } from './helpers/create-app';
import { DrizzleAsyncProvider } from '../src/drizzle/drizzle.provider';
import { seedUsers } from './seeds/users';
import { login, loginAdmin } from './helpers/login';

describe('UserController (E2E) - FIXED ROUTES', () => {
    let app: INestApplication;
    let userToken: string;
    let adminToken: string;

    beforeAll(async () => {
        app = await createTestApp();
    });

    beforeEach(async () => {
        const drizzle = app.get(DrizzleAsyncProvider);
        const { sql } = require('drizzle-orm');
        await drizzle.execute(sql`TRUNCATE TABLE users RESTART IDENTITY CASCADE`);
        await seedUsers(app, drizzle);
        
        userToken = await login(
            app, 
            process.env.SEED_USER_EMAIL, 
            process.env.SEED_USER_PASSWORD
        );
        adminToken = await loginAdmin(app);
        // // DEBUG
        // console.log('DEBUG: DB Seeding met email:', process.env.SEED_USER_EMAIL);
        // console.log(`[TEST-DEBUG] UserToken gegenereerd: ${userToken?.substring(0, 20)}...`);
    });

    describe('POST /api/users', () => {
        it('should register a new user successfully', async () => {
            const newUser = {
                firstName: 'Nieuwe',
                lastName: 'Gebruiker',
                email: 'newuser@example.com',
                password: 'password123'
            };

            const res = await request(app.getHttpServer())
                .post('/api/users')
                .send(newUser);

            expect(res.statusCode).toBe(HttpStatus.CREATED);
            expect(res.body.email).toBe(newUser.email);
            expect(res.body.passwordHash).toBeUndefined();
        });

        it('should return 409 if email already exists', async () => {
            const existingUser = {
                firstName: 'Test',
                lastName: 'User',
                email: 'test@user.com',
                password: 'password123'
            };

            const res = await request(app.getHttpServer())
                .post('/api/users')
                .send(existingUser);

            expect(res.statusCode).toBe(HttpStatus.CONFLICT);
        });
    });

    describe('GET /api/users', () => {
        it('should allow ADMIN to fetch all users', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/users')
                .auth(adminToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.items).toBeDefined();
        });
    });

    describe('GET /api/users/me', () => {
        it('should allow user to fetch their own profile', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/users/me')
                .auth(userToken, { type: 'bearer' });

            if (res.statusCode === 401) {
                console.log('DEBUG 401 Body:', res.body); 
            }

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.email).toBe('test@user.com');
        });
    });

    describe('GET /api/users/:id', () => {
        it('should allow ADMIN to fetch any user profile', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/users/1')
                .auth(adminToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.OK);
        });

        it('should deny user to fetch someone else profile (403)', async () => {
            const res = await request(app.getHttpServer())
                .get('/api/users/2')
                .auth(userToken, { type: 'bearer' });
            
            expect(res.statusCode).toBe(HttpStatus.FORBIDDEN);
        });
    });

    describe('PUT /api/users/:id', () => {
        it('should allow user to update their own name', async () => {
            const res = await request(app.getHttpServer())
                .put('/api/users/me') 
                .auth(userToken, { type: 'bearer' })
                .send({ firstName: 'Gewijzigd' });

            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.firstName).toBe('Gewijzigd');
        });
    });

    describe('POST /api/users/me/avatar', () => {
        // Geldige minimale 1×1 transparante PNG (base64)
        const VALID_PNG = Buffer.from(
            'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
            'base64',
        );

        it('should upload an avatar image and return updated user', async () => {
            const res = await request(app.getHttpServer())
                .post('/api/users/me/avatar')
                .auth(userToken, { type: 'bearer' })
                .attach('file', VALID_PNG, { filename: 'test-avatar.png', contentType: 'image/png' });

            if (res.statusCode !== HttpStatus.OK) console.log('AVATAR 400 BODY:', JSON.stringify(res.body));
            expect(res.statusCode).toBe(HttpStatus.OK);
            expect(res.body.avatarUrl).toMatch(/\/uploads\/avatars\//);
        });

        it('should return 401 when not authenticated', async () => {
            const res = await request(app.getHttpServer())
                .post('/api/users/me/avatar')
                .attach('file', VALID_PNG, { filename: 'test.png', contentType: 'image/png' });

            expect(res.statusCode).toBe(HttpStatus.UNAUTHORIZED);
        });
    });

    describe('DELETE /api/users/:id', () => {
        it('should allow user to delete their own account', async () => {
            const res = await request(app.getHttpServer())
                .delete('/api/users/me')
                .auth(userToken, { type: 'bearer' });

            expect(res.statusCode).toBe(HttpStatus.NO_CONTENT);
        });
    });

    afterAll(async () => {
        await app.close();
    });
});