import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export enum ShockSeverity {
    LOW = 'LOW',
    MEDIUM = 'MEDIUM',
    HIGH = 'HIGH',
    CRITICAL = 'CRITICAL',
}

// Aangemaakt door FastAPI via de interne endpoint (X-Internal-Api-Key vereist)
export class CreateShockEventDto {
    @ApiProperty({ example: 'AAPL', description: 'Ticker symbool, of leeg voor een marktbreed event', required: false })
    @IsOptional()
    @IsString()
    ticker?: string;

    @ApiProperty({ enum: ShockSeverity, example: ShockSeverity.HIGH })
    @IsEnum(ShockSeverity)
    severity: ShockSeverity;

    @ApiProperty({ example: 'Abnormale koersdaling van -7.2% gedetecteerd binnen 30 minuten' })
    @IsString()
    @IsNotEmpty()
    description: string;

    @ApiProperty({ example: 'python-ai', required: false })
    @IsOptional()
    @IsString()
    source?: string;
}

export class ShockEventResponseDto {
    @ApiProperty({ example: 1 })
    eventId: number;

    @ApiProperty({ example: 'AAPL', nullable: true })
    ticker: string | null;

    @ApiProperty({ enum: ShockSeverity, example: ShockSeverity.HIGH })
    severity: ShockSeverity;

    @ApiProperty({ example: 'Abnormale koersdaling van -7.2% gedetecteerd binnen 30 minuten' })
    description: string;

    @ApiProperty({ example: '2026-06-15T14:00:00.000Z' })
    detectedAt: Date;

    @ApiProperty({ example: null, nullable: true })
    resolvedAt: Date | null;

    @ApiProperty({ example: 'python-ai' })
    source: string;

    @ApiProperty({ example: false })
    isActive: boolean;
}

export class ShockEventListResponseDto {
    @ApiProperty({ type: () => [ShockEventResponseDto] })
    items: ShockEventResponseDto[];
}
