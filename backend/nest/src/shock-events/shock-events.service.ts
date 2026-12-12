import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { ShockEventsRepository, ShockEventRow } from './shock-events.repository';
import { CreateShockEventDto, ShockEventResponseDto, ShockEventListResponseDto } from './shock-events.dto';
import { EventsGateway } from '../events/events.gateway';

@Injectable()
export class ShockEventsService {
    private readonly logger = new Logger(ShockEventsService.name);

    constructor(
        private readonly shockEventsRepository: ShockEventsRepository,
        private readonly eventsGateway: EventsGateway,
    ) {}

    private toResponseDto(event: ShockEventRow): ShockEventResponseDto {
        return {
            eventId: event.eventId,
            ticker: event.ticker ?? null,
            severity: event.severity as ShockEventResponseDto['severity'],
            description: event.description,
            detectedAt: event.detectedAt,
            resolvedAt: event.resolvedAt ?? null,
            source: event.source,
            isActive: event.resolvedAt === null,
        };
    }

    async findActive(): Promise<ShockEventListResponseDto> {
        const events = await this.shockEventsRepository.findActive();
        return { items: events.map(e => this.toResponseDto(e)) };
    }

    async findAll(): Promise<ShockEventListResponseDto> {
        const events = await this.shockEventsRepository.findAll();
        return { items: events.map(e => this.toResponseDto(e)) };
    }

    async create(dto: CreateShockEventDto): Promise<ShockEventResponseDto> {
        const event = await this.shockEventsRepository.insert({
            ticker: dto.ticker,
            severity: dto.severity,
            description: dto.description,
            source: dto.source,
        });
        this.logger.warn(
            `Shock event gedetecteerd: [${event.severity}] ${event.ticker ?? 'MARKTBREED'} — ${event.description}`
        );
        const responseDto = this.toResponseDto(event);
        this.eventsGateway.emitShockDetected(responseDto);
        return responseDto;
    }

    async resolve(eventId: number): Promise<ShockEventResponseDto> {
        const updated = await this.shockEventsRepository.resolve(eventId);
        if (!updated) throw new NotFoundException(`Shock event ${eventId} niet gevonden`);
        this.logger.log(`Shock event ${eventId} gemarkeerd als opgelost`);
        return this.toResponseDto(updated);
    }
}
