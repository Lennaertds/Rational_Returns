import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, Matches } from 'class-validator';

export class EvaluateStockRequestDto {
    @ApiProperty({ example: 'AAPL', description: 'Ticker symbool om te evalueren' })
    @IsString()
    @IsNotEmpty()
    @Matches(/^[A-Z]{1,10}$/, { message: 'Ticker moet 1-10 hoofdletters zijn' })
    ticker: string;
}

export class BotEvaluationResponseDto {
    @ApiProperty({ example: 1 })
    evaluationId: number;

    @ApiProperty({ example: 1 })
    botId: number;

    @ApiProperty({ example: 'AAPL' })
    ticker: string;

    @ApiProperty({ example: 'TRADE', enum: ['TRADE', 'HOLD', 'SKIP'] })
    outcome: string;

    @ApiProperty({ example: 3, nullable: true })
    reasoningLogId: number | null;

    @ApiProperty({ example: '2026-06-15T14:00:00.000Z' })
    evaluatedAt: Date;
}

export class BotEvaluationListResponseDto {
    @ApiProperty({ type: () => [BotEvaluationResponseDto] })
    items: BotEvaluationResponseDto[];
}

// Interne type: verwachte response van FastAPI /reasoning/evaluate
export interface AiEvaluationResult {
    decision: 'BUY' | 'SELL' | 'HOLD';
    justification: string;
    sentimentScore: number;
    confidenceScore: number;
}
