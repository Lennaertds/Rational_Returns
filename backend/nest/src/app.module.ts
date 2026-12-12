// src/app.module.ts
import { Module, MiddlewareConsumer, NestModule } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { LoggerMiddleware } from './lib/logger.middleware';

import { UserModule } from './user/user.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { TransactionModule } from './transaction/transaction.module';
import { StockModule } from './stock/stock.module';
import { WatchlistModule } from './watchlist/watchlist.module'

import { HealthController } from './health/health.controller';
import { SessionModule } from './session/session.module';
import { DrizzleModule } from './drizzle/drizzle.module';
import { AuthModule } from './auth/auth.module';

import defaultConfig from './config/default';
import testConfig from './config/testing';
import devConfig from './config/development';
import prodConfig from './config/production';
import { AppController } from './app.controller';
import { BotModule } from './bot/bot.module';
import { ReasoningModule } from './reasoning/reasoning.module';
import { ShockEventsModule } from './shock-events/shock-events.module';
import { EventsModule } from './events/events.module';

const env = process.env.NODE_ENV || 'development';


@Module({
    imports: [
        ConfigModule.forRoot({
            load: [
                defaultConfig,
                env === 'testing' ? testConfig :
                    env === 'production' ? prodConfig : devConfig
            ],
            isGlobal: true,
        }),
        AuthModule,
        DrizzleModule,
        UserModule,
        PortfolioModule,
        TransactionModule,
        StockModule,
        SessionModule,
        WatchlistModule,
        BotModule,
        ReasoningModule,
        ShockEventsModule,
        EventsModule,
    ],
    controllers: [HealthController, AppController],
    providers: [],
})
export class AppModule implements NestModule {
    configure(consumer: MiddlewareConsumer) {
        consumer.apply(LoggerMiddleware).forRoutes('*');
    }
}