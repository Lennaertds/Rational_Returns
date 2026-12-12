// src/test/seed/users.ts
import { DatabaseProvider } from '../../src/drizzle/drizzle.provider';
import { users } from '../../src/drizzle/schema';
import * as argon2 from 'argon2';
import { Role } from '../../src/auth/roles';
import { INestApplication } from '@nestjs/common';
import { AuthService } from 'src/auth/auth.service';

export const seedUsers = async (app: INestApplication, drizzle: DatabaseProvider) => {
    const authService = app.get(AuthService);

    // console.log(`[DEBUG-SEED] Start seeding met ENV: USER=${process.env.SEED_USER_EMAIL}, ADMIN=${process.env.SEED_ADMIN_EMAIL}`);

    const usersToInsert = await Promise.all([
        {
            firstName: 'Test',
            lastName: 'User',
            email: process.env.SEED_USER_EMAIL!,
            roles: [Role.USER],
            password: process.env.SEED_USER_PASSWORD!,
        },
        {
            firstName: 'Test',
            lastName: 'Admin',
            email: process.env.SEED_ADMIN_EMAIL!,
            roles: [Role.ADMIN],
            password: process.env.SEED_ADMIN_PASSWORD!,
        }
    ].map(async (u) => {
        const hash = await authService.hashPassword(u.password);
        // console.log(`[DEBUG-SEED] Voorbereiden user: ${u.email}`);
        return {
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email,
            roles: u.roles,
            passwordHash: hash,
            avatarUrl: '/uploads/avatars/Goofy.png',
        };
    }));

    const result = await drizzle.insert(users).values(usersToInsert).returning();
    // console.log(`[DEBUG-SEED] Database bevestigt insert van: ${result.map(u => u.email).join(', ')}`);
};

export const clearUsers = async (drizzle: DatabaseProvider) => {
    const { sql } = require('drizzle-orm');
    await drizzle.execute(sql`TRUNCATE TABLE users RESTART IDENTITY CASCADE`);
};