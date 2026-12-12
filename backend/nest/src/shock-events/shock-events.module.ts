import { Module } from '@nestjs/common';
import { ShockEventsController } from './shock-events.controller';
import { ShockEventsService } from './shock-events.service';
import { ShockEventsRepository } from './shock-events.repository';
import { DrizzleModule } from '../drizzle/drizzle.module';
import { EventsModule } from '../events/events.module';

@Module({
    imports: [DrizzleModule, EventsModule],
    controllers: [ShockEventsController],
    providers: [ShockEventsService, ShockEventsRepository],
    exports: [ShockEventsService],
})
export class ShockEventsModule {}
