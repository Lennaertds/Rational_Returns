import { Injectable, NotFoundException, ForbiddenException, ServiceUnavailableException } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { CreateBotDto, UpdateBotDto, BotResponseDto, BotListResponseDto } from './bot.dto';
import { BotRepository, BotRow } from './bot.repository';
import { BotEvaluationRepository, BotEvaluationRow } from './evaluations/bot-evaluation.repository';
import { ReasoningService } from '../reasoning/reasoning.service';
import { Decision } from '../reasoning/reasoning.dto';
import { AiEvaluationResult, BotEvaluationResponseDto, BotEvaluationListResponseDto } from './evaluations/bot-evaluation.dto';

@Injectable()
export class BotService {
    private readonly logger = new Logger(BotService.name);

    constructor(
        private readonly botRepository: BotRepository,
        private readonly botEvaluationRepository: BotEvaluationRepository,
        private readonly reasoningService: ReasoningService,
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) {}

    private toResponseDto(bot: BotRow & { portfolio?: unknown }): BotResponseDto {
        return {
            botId: bot.botId,
            name: bot.name,
            strategyType: bot.strategyType as BotResponseDto['strategyType'],
            isActive: bot.isActive,
            config: (bot.config ?? {}) as BotResponseDto['config'],
            allocatedCapital: bot.allocatedCapital / 100,
            lastEvaluatedAt: bot.lastEvaluatedAt ?? null,
        };
    }

    async create(userId: number, dto: CreateBotDto): Promise<BotResponseDto> {
        const portfolio = await this.botRepository.findPortfolioByIdAndUser(dto.portfolioId, userId);
        if (!portfolio) throw new NotFoundException('Portfolio niet gevonden of niet van jou');

        const allocatedCapitalCents = dto.allocatedCapital != null
            ? Math.round(dto.allocatedCapital * 100)
            : 0;

        if (allocatedCapitalCents > portfolio.currentBalance) {
            throw new ForbiddenException('Toegewezen kapitaal overschrijdt het portfolio-saldo');
        }

        const newBot = await this.botRepository.insert({
            userId,
            name: dto.name,
            strategyType: dto.strategyType,
            isActive: true,
            config: dto.config ?? {},
            allocatedCapital: allocatedCapitalCents,
        });

        await this.botRepository.linkToPortfolio(dto.portfolioId, newBot.botId);
        this.logger.log(`Bot aangemaakt: ${newBot.botId} (${dto.strategyType}) voor user ${userId}`);
        return this.toResponseDto(newBot);
    }

    async findAllByUser(userId: number): Promise<BotListResponseDto> {
        const bots = await this.botRepository.findAllByUser(userId);
        return { items: bots.map(b => this.toResponseDto(b)) };
    }

    async findOne(userId: number, botId: number): Promise<BotResponseDto> {
        const bot = await this.botRepository.findById(botId);
        if (!bot) throw new NotFoundException('Bot niet gevonden');
        if (bot.userId !== userId) throw new ForbiddenException('Dit is niet jouw bot');
        return this.toResponseDto(bot);
    }

    async findOneRaw(userId: number, botId: number): Promise<BotRow & { portfolio?: unknown }> {
        const bot = await this.botRepository.findById(botId);
        if (!bot) throw new NotFoundException('Bot niet gevonden');
        if (bot.userId !== userId) throw new ForbiddenException('Dit is niet jouw bot');
        return bot;
    }

    async update(userId: number, botId: number, dto: UpdateBotDto): Promise<BotResponseDto> {
        await this.findOneRaw(userId, botId);

        const updateData: Parameters<BotRepository['update']>[1] = {};
        if (dto.name !== undefined) updateData.name = dto.name;
        if (dto.strategyType !== undefined) updateData.strategyType = dto.strategyType;
        if (dto.isActive !== undefined) updateData.isActive = dto.isActive;
        if (dto.config !== undefined) updateData.config = dto.config;
        if (dto.allocatedCapital !== undefined) updateData.allocatedCapital = Math.round(dto.allocatedCapital * 100);

        const updated = await this.botRepository.update(botId, updateData);
        if (!updated) throw new NotFoundException('Bot niet gevonden');
        return this.toResponseDto(updated);
    }

    async remove(userId: number, botId: number): Promise<void> {
        await this.findOneRaw(userId, botId);
        await this.botRepository.unlinkFromPortfolios(botId);
        await this.botRepository.delete(botId);
    }

    async evaluate(userId: number, botId: number, ticker: string): Promise<BotEvaluationResponseDto> {
        await this.findOneRaw(userId, botId);
        const upperTicker = ticker.toUpperCase();
        const aiUrl = this.configService.get<string>('aiEngine.url') ?? 'http://python-ai:8000';

        let aiResult: AiEvaluationResult;
        try {
            const response = await firstValueFrom(
                this.httpService.post<AiEvaluationResult>(`${aiUrl}/reasoning/evaluate`, {
                    botId,
                    ticker: upperTicker,
                })
            );
            aiResult = response.data;
        } catch (error) {
            this.logger.error(`FastAPI /reasoning/evaluate niet bereikbaar: ${(error as Error).message}`);
            throw new ServiceUnavailableException('AI engine is momenteel niet beschikbaar');
        }

        const reasoningLog = await this.reasoningService.create({
            botId,
            ticker: upperTicker,
            decision: aiResult.decision as Decision,
            justification: aiResult.justification,
            sentimentScore: aiResult.sentimentScore,
            confidenceScore: aiResult.confidenceScore,
        });

        const outcome = aiResult.decision === 'HOLD' ? 'HOLD' : 'TRADE';

        const evaluation = await this.botEvaluationRepository.insert({
            botId,
            ticker: upperTicker,
            outcome: outcome as BotEvaluationRow['outcome'],
            reasoningLogId: reasoningLog.logId,
        });

        await this.botRepository.updateLastEvaluated(botId);

        return {
            evaluationId: evaluation.evaluationId,
            botId: evaluation.botId,
            ticker: evaluation.ticker,
            outcome: evaluation.outcome,
            reasoningLogId: evaluation.reasoningLogId ?? null,
            evaluatedAt: evaluation.evaluatedAt,
        };
    }

    async findEvaluations(userId: number, botId: number): Promise<BotEvaluationListResponseDto> {
        await this.findOneRaw(userId, botId);
        const evaluations = await this.botEvaluationRepository.findByBot(botId);
        return {
            items: evaluations.map(e => ({
                evaluationId: e.evaluationId,
                botId: e.botId,
                ticker: e.ticker,
                outcome: e.outcome,
                reasoningLogId: e.reasoningLogId ?? null,
                evaluatedAt: e.evaluatedAt,
            })),
        };
    }
}
