import { Module } from '@nestjs/common';
import { ReasoningController } from './reasoning.controller';
import { ReasoningService } from './reasoning.service';
import { ReasoningRepository } from './reasoning.repository';
import { DrizzleModule } from '../drizzle/drizzle.module';
import { EventsModule } from '../events/events.module';

@Module({
    imports: [DrizzleModule, EventsModule],
    controllers: [ReasoningController],
    providers: [ReasoningService, ReasoningRepository],
    exports: [ReasoningService],
})
export class ReasoningModule {}
