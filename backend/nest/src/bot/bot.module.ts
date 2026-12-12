import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { BotService } from './bot.service';
import { BotController } from './bot.controller';
import { BotRepository } from './bot.repository';
import { BotEvaluationRepository } from './evaluations/bot-evaluation.repository';
import { DrizzleModule } from '../drizzle/drizzle.module';
import { ReasoningModule } from '../reasoning/reasoning.module';

@Module({
    imports: [
        DrizzleModule,
        HttpModule,
        ReasoningModule,
    ],
    controllers: [BotController],
    providers: [BotService, BotRepository, BotEvaluationRepository],
    exports: [BotService],
})
export class BotModule {}
