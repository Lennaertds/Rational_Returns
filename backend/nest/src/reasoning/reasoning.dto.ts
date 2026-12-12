import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNotEmpty, IsPositive, IsString, Max, Min } from 'class-validator';

export enum Decision {
    BUY = 'BUY',
    SELL = 'SELL',
    HOLD = 'HOLD',
}

// Intern gebruikt door bot.service.ts na een FastAPI-evaluatie — niet direct door de frontend
export class CreateReasoningLogDto {
    @ApiProperty({ example: 1 })
    @IsInt()
    @IsPositive()
    botId: number;

    @ApiProperty({ example: 'AAPL' })
    @IsString()
    @IsNotEmpty()
    ticker: string;

    @ApiProperty({ enum: Decision, example: Decision.BUY })
    @IsEnum(Decision)
    decision: Decision;

    @ApiProperty({ example: 'Sterk positief sentiment in tech-sector gecombineerd met...' })
    @IsString()
    @IsNotEmpty()
    justification: string;

    @ApiProperty({ example: 72, description: 'Sentimentscore van -100 (bearish) tot 100 (bullish)' })
    @IsInt()
    @Min(-100)
    @Max(100)
    sentimentScore: number;

    @ApiProperty({ example: 85, description: 'Confidence van het LLM-model: 0 tot 100' })
    @IsInt()
    @Min(0)
    @Max(100)
    confidenceScore: number;
}

export class ReasoningLogResponseDto {
    @ApiProperty({ example: 1 })
    logId: number;

    @ApiProperty({ example: 1 })
    botId: number;

    @ApiProperty({ example: 'AAPL' })
    ticker: string;

    @ApiProperty({ enum: Decision, example: Decision.BUY })
    decision: Decision;

    @ApiProperty({ example: 'Sterk positief sentiment in tech-sector gecombineerd met...' })
    justification: string;

    @ApiProperty({ example: 72 })
    sentimentScore: number;

    @ApiProperty({ example: 85 })
    confidenceScore: number;

    @ApiProperty({ example: '2026-06-15T14:00:00.000Z' })
    createdAt: Date;
}

export class ReasoningLogListResponseDto {
    @ApiProperty({ type: () => [ReasoningLogResponseDto] })
    items: ReasoningLogResponseDto[];
}
