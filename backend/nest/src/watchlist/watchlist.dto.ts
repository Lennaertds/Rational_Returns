// src/watchlist/watchlist.dto.ts

import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, MaxLength } from 'class-validator';

export class CreateWatchlistRequestDto {
    @ApiProperty({ example: 'Tech Favourites', description: 'Naam van de watchlist' })
    @IsString()
    @MaxLength(255)
    name: string;

    @ApiProperty({ example: 'Mijn favoriete tech-aandelen', required: false })
    @IsString()
    @IsOptional()
    @MaxLength(1000)
    description?: string;
}

export class UpdateWatchlistRequestDto {
    @ApiProperty({ example: 'Bijgewerkte naam', required: false })
    @IsString()
    @IsOptional()
    @MaxLength(255)
    name?: string;

    @ApiProperty({ example: 'Bijgewerkte beschrijving', required: false })
    @IsString()
    @IsOptional()
    @MaxLength(1000)
    description?: string;
}

export class WatchlistResponseDto {
    @ApiProperty({ example: 1 })
    watchlistId: number;

    @ApiProperty({ example: 'Tech Favourites' })
    name: string;

    @ApiProperty({ example: 'Mijn favoriete tech-aandelen', required: false })
    description?: string;

    @ApiProperty({ example: 1 })
    userId: number;

    @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
    createdAt: Date;
}

export class WatchlistsListResponseDto {
    @ApiProperty({ type: () => [WatchlistResponseDto] })
    items: WatchlistResponseDto[];
}

export class WatchlistStockResponseDto {
    @ApiProperty({ example: 1 })
    stockId: number;

    @ApiProperty({ example: 'AAPL' })
    ticker: string;

    @ApiProperty({ example: 15000 })
    currentPrice: number;
}

export class WatchlistItemResponseDto {
    @ApiProperty({ example: '2025-12-12T10:00:00Z' })
    addedAt: Date;

    @ApiProperty({ type: () => WatchlistStockResponseDto })
    stock: WatchlistStockResponseDto;
}

export class WatchlistListResponseDto {
    @ApiProperty({ type: () => [WatchlistItemResponseDto] })
    items: WatchlistItemResponseDto[];
}