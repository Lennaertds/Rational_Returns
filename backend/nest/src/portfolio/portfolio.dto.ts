// src/portfolio/portfolio.dto.ts

import { ApiProperty } from '@nestjs/swagger';
import { IsString as NsdIsString } from 'nestjs-swagger-dto';


export class CreatePortfolioRequestDto {
    @NsdIsString({
        name: 'name',
        maxLength: 255,
        description: 'Naam van de portefeuille',
        example: 'Mijn Crypto Avontuur'
    })
    name: string;
}

export class UpdatePortfolioRequestDto {
    @NsdIsString({
        name: 'name',
        maxLength: 255,
        optional: true,
        description: 'Nieuwe naam van de portefeuille (optioneel)',
        example: 'Mijn Gecorrigeerde Portefeuille'
    })
    name?: string;
}

export class PortfolioResponseDto {
    @ApiProperty({ example: 1 })
    portfolioId: number;

    @ApiProperty({ example: 'Mijn Portfolio' })
    name: string;

    @ApiProperty({ example: 1 })
    userId: number;

    @ApiProperty({ example: 0, description: 'Balans in centen' })
    currentBalance: number;

    @ApiProperty({ example: 1, required: false })
    botId?: number; 
}

export class PortfolioListResponseDto {
    @ApiProperty({ type: () => [PortfolioResponseDto], description: 'Lijst met portefeuilles' })
    items: PortfolioResponseDto[];
}

export class PositionResponseDto {
    @ApiProperty({ example: 1 })
    positionId: number;

    @ApiProperty({ example: 1 })
    portfolioId: number;

    @ApiProperty({ example: 1 })
    stockId: number;

    @ApiProperty({ example: 'AAPL' })
    ticker: string;

    @ApiProperty({ example: 'Apple Inc.' })
    stockName: string;

    @ApiProperty({ example: 10, description: 'Aantal aandelen' })
    quantity: number;

    @ApiProperty({ example: 178.50, description: 'Gewogen gemiddelde aankoopprijs in euro' })
    avgEntryPrice: number;

    @ApiProperty({ example: 1785.00, description: 'Totale kostprijs in euro' })
    totalCost: number;

    @ApiProperty({ example: 192.30, description: 'Huidige marktprijs in euro' })
    currentPrice: number;

    @ApiProperty({ example: 1923.00, description: 'Huidige marktwaarde in euro' })
    marketValue: number;

    @ApiProperty({ example: 138.00, description: 'Ongerealiseerde P&L in euro' })
    unrealizedPnL: number;

    @ApiProperty({ example: 7.73, description: 'Ongerealiseerde P&L in %' })
    unrealizedPnLPct: number;
}

export class PositionsListResponseDto {
    @ApiProperty({ type: () => [PositionResponseDto] })
    items: PositionResponseDto[];

    @ApiProperty({ example: 5230.50, description: 'Totale marktwaarde van alle posities in euro' })
    totalMarketValue: number;

    @ApiProperty({ example: 430.20, description: 'Totale ongerealiseerde P&L in euro' })
    totalUnrealizedPnL: number;
}

export class PortfolioSnapshotDto {
    @ApiProperty({ example: '2026-06-15' })
    snapshotDate: string;

    @ApiProperty({ example: 12500.00, description: 'Totale portfolio-waarde in euro' })
    totalValue: number;

    @ApiProperty({ example: 2500.00, description: 'P&L in euro (positief = winst)' })
    totalPnL: number;
}

export class PortfolioPerformanceResponseDto {
    @ApiProperty({ example: 1 })
    portfolioId: number;

    @ApiProperty({ example: 'Mijn Portfolio' })
    name: string;

    @ApiProperty({ type: () => [PortfolioSnapshotDto] })
    snapshots: PortfolioSnapshotDto[];
}