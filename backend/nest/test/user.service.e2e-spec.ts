// test/user.service.e2e-spec.ts
import { Test, TestingModule } from '@nestjs/testing';
import { UserService } from '../src/user/user.service';
import { DrizzleAsyncProvider, DatabaseProvider } from '../src/drizzle/drizzle.provider';
import { NotFoundException, ConflictException } from '@nestjs/common';
import { createTestApp } from './helpers/create-app';
import { clearUsers, seedUsers } from './seeds/users';
import { INestApplication } from '@nestjs/common';
import * as argon2 from 'argon2';
import { Role } from 'src/auth/roles';

describe('UserService (Integration)', () => {
    let app: INestApplication;
    let service: UserService;
    let drizzle: DatabaseProvider;

    beforeAll(async () => {
        app = await createTestApp();
        service = app.get<UserService>(UserService);
        drizzle = app.get<DatabaseProvider>(DrizzleAsyncProvider);
    });

    beforeEach(async () => {
        await clearUsers(drizzle);
    });

    afterAll(async () => {
        await app.close();
    });

    describe('findAll', () => {
        it('should return all users from the real database', async () => {
            await seedUsers(app, drizzle); 
            const users = await service.findAll();
            expect(Array.isArray(users)).toBe(true);
            expect(users.length).toBeGreaterThanOrEqual(1);
            expect(users[0]).toHaveProperty('email');
        });
    });

    describe('findById', () => {
        it('should return a user when the ID exists', async () => {
            await seedUsers(app, drizzle);
            const allUsers = await service.findAll();
            const targetId = allUsers[0].userId;

            const user = await service.findById(targetId);
            expect(user.userId).toBe(targetId);
        });

        it('should throw NotFoundException if user does not exist', async () => {
            await expect(service.findById(9999)).rejects.toThrow(NotFoundException);
        });
    });

    describe('updateById', () => {
        it('should update user data in the actual database', async () => {
            await seedUsers(app, drizzle);
            const allUsers = await service.findAll();
            const targetId = allUsers[0].userId;

            const updated = await service.updateById(targetId, { firstName: 'Jan-Peter' });
            
            expect(updated.firstName).toBe('Jan-Peter');
            
            const check = await service.findById(targetId);
            expect(check.firstName).toBe('Jan-Peter');
        });

        it('should throw ConflictException when updating to an existing email', async () => {
            const hash = await argon2.hash('password123');
            const userSchema = require('../src/drizzle/schema').users;

            const insertedUsers = await drizzle.insert(userSchema).values([
                { firstName: 'U1', lastName: 'L1', email: 'user1@test.com', passwordHash: hash, roles: [Role.USER] }, 
                { firstName: 'U2', lastName: 'L2', email: 'user2@test.com', passwordHash: hash, roles: [Role.USER] }
            ]).returning();

            const user1Id = insertedUsers[0].userId;
            const user2Email = insertedUsers[1].email;

            await expect(
                service.updateById(user1Id, { email: user2Email })
            ).rejects.toThrow(ConflictException);
        });
    });

    describe('deleteById', () => {
        it('should permanently remove a user from the database', async () => {
            await seedUsers(app, drizzle);
            const all = await service.findAll();
            const targetId = all[0].userId;

            await service.deleteById(targetId);

            await expect(service.findById(targetId)).rejects.toThrow(NotFoundException);
        });

        it('should throw NotFoundException when deleting non-existent ID', async () => {
            await expect(service.deleteById(9999)).rejects.toThrow(NotFoundException);
        });
    });

    describe('updateAvatar', () => {
        it('should update the avatarUrl of an existing user', async () => {
            await seedUsers(app, drizzle);
            const allUsers = await service.findAll();
            const targetId = allUsers[0].userId;
            const newAvatarUrl = '/uploads/avatars/Mickey_Mouse.png';

            const result = await service.updateAvatar(targetId, newAvatarUrl);

            expect(result.userId).toBe(targetId);
            expect(result.avatarUrl).toBe(newAvatarUrl);
        });

        it('should persist the new avatarUrl when fetched afterwards', async () => {
            await seedUsers(app, drizzle);
            const allUsers = await service.findAll();
            const targetId = allUsers[0].userId;
            const newAvatarUrl = '/uploads/avatars/donald_duck.png';

            await service.updateAvatar(targetId, newAvatarUrl);
            const fetched = await service.findById(targetId);

            expect(fetched.avatarUrl).toBe(newAvatarUrl);
        });

        it('should throw NotFoundException when updating avatar for non-existent user', async () => {
            await expect(
                service.updateAvatar(9999, '/uploads/avatars/Goofy.png'),
            ).rejects.toThrow(NotFoundException);
        });
    });
});