import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsInt, IsEnum, IsObject, IsNumber, Min, Max } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';

export enum StrategyType {
    SENTIMENT_LT = 'SENTIMENT_LT',
    MOMENTUM = 'MOMENTUM',
    VALUE = 'VALUE',
    CUSTOM = 'CUSTOM',
}

export class BotConfigDto {
    @ApiProperty({ example: ['Technology', 'Energy'], required: false })
    @IsOptional()
    sectors?: string[];

    @ApiProperty({ example: ['AI', 'Clean Energy'], required: false })
    @IsOptional()
    themes?: string[];

    @ApiProperty({ example: 5, description: 'Stop-loss drempel in procent', required: false })
    @IsOptional()
    @IsNumber()
    @Min(0)
    @Max(100)
    stopLossPercent?: number;

    @ApiProperty({ example: 20, description: 'Max positiegrootte als % van portfolio', required: false })
    @IsOptional()
    @IsNumber()
    @Min(1)
    @Max(100)
    maxPositionSizePercent?: number;

    @ApiProperty({ example: 24, description: 'Evaluatie-interval in uren', required: false })
    @IsOptional()
    @IsNumber()
    @Min(1)
    evaluationIntervalHours?: number;
}

export class CreateBotDto {
    @ApiProperty({ example: 'AlphaBot 3000' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ enum: StrategyType, example: StrategyType.SENTIMENT_LT })
    @IsEnum(StrategyType)
    strategyType: StrategyType;

    @ApiProperty({ example: 1, description: 'ID van het gekoppelde portfolio' })
    @IsInt()
    portfolioId: number;

    @ApiProperty({ type: BotConfigDto, required: false })
    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => BotConfigDto)
    config?: BotConfigDto;

    @ApiProperty({ example: 10000, description: 'Toegewezen kapitaal in euro (wordt intern omgezet naar centen)', required: false })
    @IsOptional()
    @IsNumber()
    @Min(0)
    allocatedCapital?: number;
}

export class UpdateBotDto {
    @ApiProperty({ example: 'Nieuwe botnaam', required: false })
    @IsOptional()
    @IsString()
    name?: string;

    @ApiProperty({ enum: StrategyType, required: false })
    @IsOptional()
    @IsEnum(StrategyType)
    strategyType?: StrategyType;

    @ApiProperty({ example: true, required: false })
    @IsOptional()
    @IsBoolean()
    isActive?: boolean;

    @ApiProperty({ type: BotConfigDto, required: false })
    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => BotConfigDto)
    config?: BotConfigDto;

    @ApiProperty({ example: 15000, description: 'Toegewezen kapitaal in euro', required: false })
    @IsOptional()
    @IsNumber()
    @Min(0)
    allocatedCapital?: number;
}

export class BotResponseDto {
    @ApiProperty({ example: 1 })
    botId: number;

    @ApiProperty({ example: 'AlphaBot 3000' })
    name: string;

    @ApiProperty({ enum: StrategyType, example: StrategyType.SENTIMENT_LT })
    strategyType: StrategyType;

    @ApiProperty({ example: true })
    isActive: boolean;

    @ApiProperty({ type: BotConfigDto })
    config: BotConfigDto;

    @ApiProperty({ example: 10000.00, description: 'Toegewezen kapitaal in euro' })
    allocatedCapital: number;

    @ApiProperty({ example: '2026-06-15T14:00:00.000Z', nullable: true })
    lastEvaluatedAt: Date | null;
}

export class BotListResponseDto {
    @ApiProperty({ type: () => [BotResponseDto] })
    items: BotResponseDto[];
}
