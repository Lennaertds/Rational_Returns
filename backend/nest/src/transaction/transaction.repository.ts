// src/transaction/transaction.repository.ts
import { Injectable } from '@nestjs/common';
import { InjectDrizzle, DatabaseProvider } from '../drizzle/drizzle.provider';
import { transactions, portfolios } from '../drizzle/schema';
import { eq, inArray } from 'drizzle-orm';

export type TransactionRow = typeof transactions.$inferSelect;

@Injectable()
export class TransactionRepository {
    constructor(@InjectDrizzle() private readonly db: DatabaseProvider) { }

    async findAll(): Promise<(TransactionRow & { stock: any; portfolio: any })[]> {
        return this.db.query.transactions.findMany({
            with: { stock: true, portfolio: true },
        }) as any;
    }

    async findById(id: number): Promise<(TransactionRow & { stock: any; portfolio: any }) | undefined> {
        return this.db.query.transactions.findFirst({
            where: eq(transactions.transactionId, id),
            with: { stock: true, portfolio: true },
        }) as any;
    }

    async insert(data: {
        portfolioId: number;
        stockId: number;
        type: TransactionRow['type'];
        source: TransactionRow['source'];
        quantity: number;
        priceAtExecution: number;
        reasoningLogId?: number;
        realizedPnLCents?: number;
    }): Promise<TransactionRow> {
        const [tx] = await this.db.insert(transactions).values(data).returning();
        return tx;
    }

    async delete(id: number): Promise<boolean> {
        const result = await this.db.delete(transactions)
            .where(eq(transactions.transactionId, id))
            .returning({ id: transactions.transactionId });
        return result.length > 0;
    }

    async update(id: number, data: Partial<Pick<TransactionRow, 'quantity' | 'priceAtExecution'>>): Promise<TransactionRow | undefined> {
        const [updated] = await this.db.update(transactions)
            .set(data)
            .where(eq(transactions.transactionId, id))
            .returning();
        return updated;
    }

    async findAllByUser(userId: number): Promise<(TransactionRow & { stock: any; portfolio: any })[]> {
        const userPortfolioIds = this.db
            .select({ id: portfolios.portfolioId })
            .from(portfolios)
            .where(eq(portfolios.userId, userId));

        return this.db.query.transactions.findMany({
            where: inArray(transactions.portfolioId, userPortfolioIds),
            with: { stock: true, portfolio: true },
        }) as any;
    }
}
