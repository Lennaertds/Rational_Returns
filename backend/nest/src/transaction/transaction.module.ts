import { Module } from '@nestjs/common';
import { TransactionController } from './transaction.controller';
import { TransactionService } from './transaction.service';
import { TransactionRepository } from './transaction.repository';
import { PortfolioModule } from '../portfolio/portfolio.module';
import { StockModule } from '../stock/stock.module';
import { DrizzleModule } from '../drizzle/drizzle.module';

@Module({
    imports: [PortfolioModule, StockModule, DrizzleModule],
    controllers: [TransactionController],
    providers: [TransactionService, TransactionRepository],
})
export class TransactionModule { }
