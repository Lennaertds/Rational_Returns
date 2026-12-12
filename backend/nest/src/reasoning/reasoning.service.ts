import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { ReasoningRepository, ReasoningLogRow } from './reasoning.repository';
import { CreateReasoningLogDto, ReasoningLogResponseDto, ReasoningLogListResponseDto } from './reasoning.dto';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class ReasoningService {
    private readonly logger = new Logger(ReasoningService.name);

    constructor(
        private readonly reasoningRepository: ReasoningRepository,
        private readonly eventsGateway: EventsGateway,
    ) {}

    private toResponseDto(log: ReasoningLogRow): ReasoningLogResponseDto {
        return {
            logId: log.logId,
            botId: log.botId,
            ticker: log.ticker,
            decision: log.decision as ReasoningLogResponseDto['decision'],
            justification: log.justification,
            sentimentScore: log.sentimentScore,
            confidenceScore: log.confidenceScore,
            createdAt: log.createdAt,
        };
    }

    async findAll(): Promise<ReasoningLogListResponseDto> {
        const logs = await this.reasoningRepository.findAll();
        return { items: logs.map(l => this.toResponseDto(l)) };
    }

    async findByBot(requestingUserId: number, botId: number, botOwnerUserId: number): Promise<ReasoningLogListResponseDto> {
        if (requestingUserId !== botOwnerUserId) {
            throw new ForbiddenException('Geen toegang tot de reasoning logs van deze bot');
        }
        const logs = await this.reasoningRepository.findByBot(botId);
        return { items: logs.map(l => this.toResponseDto(l)) };
    }

    async findByTicker(ticker: string): Promise<ReasoningLogListResponseDto> {
        const logs = await this.reasoningRepository.findByTicker(ticker);
        return { items: logs.map(l => this.toResponseDto(l)) };
    }

    async create(dto: CreateReasoningLogDto): Promise<ReasoningLogResponseDto> {
        const log = await this.reasoningRepository.insert({
            botId: dto.botId,
            ticker: dto.ticker,
            decision: dto.decision,
            justification: dto.justification,
            sentimentScore: dto.sentimentScore,
            confidenceScore: dto.confidenceScore,
        });
        this.logger.log(`Reasoning log aangemaakt: ${log.logId} — ${log.ticker} → ${log.decision}`);
        const responseDto = this.toResponseDto(log);
        this.eventsGateway.emitReasoningLogCreated(responseDto);
        return responseDto;
    }

    async findOneOrFail(logId: number): Promise<ReasoningLogResponseDto> {
        const log = await this.reasoningRepository.findById(logId);
        if (!log) throw new NotFoundException(`Reasoning log ${logId} niet gevonden`);
        return this.toResponseDto(log);
    }
}
