// src/watchlist/watchlist.module.ts
import { Module } from '@nestjs/common';
import { WatchlistController } from './watchlist.controller';
import { WatchlistService } from './watchlist.service';
import { WatchlistRepository } from './watchlist.repository';
import { DrizzleModule } from '../drizzle/drizzle.module';

@Module({
    imports: [DrizzleModule],
    controllers: [WatchlistController],
    providers: [WatchlistService, WatchlistRepository],
    exports: [WatchlistService, WatchlistRepository],
})
export class WatchlistModule { }