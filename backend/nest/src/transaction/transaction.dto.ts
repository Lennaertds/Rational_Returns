import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsPositive, IsInt, IsEnum, IsNotEmpty, IsOptional } from 'class-validator';

export enum TransactionType {
    BUY = 'BUY',
    SELL = 'SELL',
}

export enum TransactionSource {
    MANUAL = 'MANUAL',
    BOT = 'BOT',
}

export class CreateTransactionRequestDto {
    @ApiProperty({ enum: TransactionType, example: TransactionType.BUY })
    @IsEnum(TransactionType)
    @IsNotEmpty()
    type: TransactionType;

    @ApiProperty({ example: 10, description: 'Aantal aandelen' })
    @IsNumber()
    @IsPositive()
    quantity: number;

    @ApiProperty({ example: 150.75, description: 'Prijs per aandeel in euro' })
    @IsNumber()
    @IsPositive()
    priceAtExecution: number;

    @ApiProperty({ example: 1 })
    @IsInt()
    @IsPositive()
    stockId: number;

    @ApiProperty({ example: 1 })
    @IsInt()
    @IsPositive()
    portfolioId: number;

    @ApiProperty({ enum: TransactionSource, default: TransactionSource.MANUAL, required: false })
    @IsOptional()
    @IsEnum(TransactionSource)
    source?: TransactionSource;

    @ApiProperty({ example: 5, description: 'ID van het bijhorende Reasoning Log (enkel bij BOT-trades)', required: false })
    @IsOptional()
    @IsInt()
    @IsPositive()
    reasoningLogId?: number;
}

export class UpdateTransactionRequestDto {
    @ApiProperty({ example: 5, required: false })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    quantity?: number;

    @ApiProperty({ example: 160.00, required: false })
    @IsOptional()
    @IsNumber()
    @IsPositive()
    priceAtExecution?: number;
}

export class TransactionResponseDto {
    @ApiProperty({ example: 1 })
    transactionId: number;

    @ApiProperty({ enum: TransactionType, example: TransactionType.BUY })
    type: TransactionType;

    @ApiProperty({ enum: TransactionSource, example: TransactionSource.MANUAL })
    source: TransactionSource;

    @ApiProperty({ example: 10 })
    quantity: number;

    @ApiProperty({ example: 150.75 })
    priceAtExecution: number;

    @ApiProperty({ example: 1 })
    portfolioId: number;

    @ApiProperty({ example: 1 })
    stockId: number;

    @ApiProperty({ example: 5, nullable: true })
    reasoningLogId: number | null;

    @ApiProperty({ example: '2026-06-15T14:00:00.000Z' })
    executedAt: Date;
}

export class TransactionListResponseDto {
    @ApiProperty({ type: () => [TransactionResponseDto] })
    items: TransactionResponseDto[];
}
