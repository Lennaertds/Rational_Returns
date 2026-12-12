// src/user/user.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { users } from '../drizzle/schema';
import { eq } from 'drizzle-orm';
import { InternalUser } from '../types/user';

@Injectable()
export class UserRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async insert(data: {
        firstName: string;
        lastName: string;
        email: string;
        passwordHash: string;
        roles: ('user' | 'admin')[];
    }): Promise<InternalUser> {
        const [user] = await this.db.insert(users).values(data).returning();
        return user;
    }

    async findAll(): Promise<Omit<InternalUser, 'passwordHash'>[]> {
        return this.db.query.users.findMany({
            columns: { passwordHash: false },
        });
    }

    async findById(id: number): Promise<Omit<InternalUser, 'passwordHash'> | undefined> {
        return this.db.query.users.findFirst({
            where: eq(users.userId, id),
            columns: { passwordHash: false },
        });
    }

    async findByEmail(email: string): Promise<InternalUser | undefined> {
        return this.db.query.users.findFirst({
            where: eq(users.email, email),
        });
    }

    async update(id: number, data: Partial<Pick<InternalUser, 'firstName' | 'lastName' | 'email'>>): Promise<Omit<InternalUser, 'passwordHash'> | undefined> {
        const [updated] = await this.db.update(users)
            .set(data)
            .where(eq(users.userId, id))
            .returning({
                userId: users.userId,
                firstName: users.firstName,
                lastName: users.lastName,
                email: users.email,
                roles: users.roles,
                avatarUrl: users.avatarUrl,
                createdAt: users.createdAt,
            });
        return updated;
    }

    async updateAvatar(id: number, avatarUrl: string): Promise<InternalUser | undefined> {
        const [updated] = await this.db.update(users)
            .set({ avatarUrl })
            .where(eq(users.userId, id))
            .returning();
        return updated;
    }

    async delete(id: number): Promise<boolean> {
        const result = await this.db.delete(users)
            .where(eq(users.userId, id))
            .returning({ id: users.userId });
        return result.length > 0;
    }
}
