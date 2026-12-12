import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ConfigModule } from '@nestjs/config';
import { StockService } from './stock.service';
import { StockController } from './stock.controller';
import { StockRepository } from './stock.repository';
import { StockPriceApiService } from './stock-price-api.service';
import { DrizzleModule } from '../drizzle/drizzle.module';
import { EventsModule } from '../events/events.module';

@Module({
    imports: [DrizzleModule, HttpModule, ConfigModule, EventsModule],
    providers: [StockService, StockRepository, StockPriceApiService],
    controllers: [StockController],
    exports: [StockService, StockRepository],
})
export class StockModule {}
