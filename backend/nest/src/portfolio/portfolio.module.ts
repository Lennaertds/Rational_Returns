import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PortfolioController } from './portfolio.controller';
import { PortfolioService } from './portfolio.service';
import { PortfolioRepository } from './portfolio.repository';
import { PortfolioSnapshotRepository } from './portfolio-snapshot.repository';
import { PositionRepository } from './position.repository';
import { PortfolioScheduler } from './portfolio.scheduler';
import { DrizzleModule } from '../drizzle/drizzle.module';

@Module({
    imports: [DrizzleModule, ScheduleModule.forRoot()],
    controllers: [PortfolioController],
    providers: [
        PortfolioService,
        PortfolioRepository,
        PortfolioSnapshotRepository,
        PositionRepository,
        PortfolioScheduler,
    ],
    exports: [PortfolioService, PositionRepository],
})
export class PortfolioModule {}
