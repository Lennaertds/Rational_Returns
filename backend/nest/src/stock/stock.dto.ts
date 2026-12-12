import { ApiProperty } from '@nestjs/swagger';
import { IsString as NsdIsString, IsNumber as NsdIsNumber } from 'nestjs-swagger-dto';
import { IsPositive, IsOptional, IsString } from 'class-validator';

export class StockRequestDto {
    @NsdIsString({
        name: 'ticker',
        maxLength: 10,
        description: 'Ticker symbool (bv. AAPL)',
        example: 'AAPL',
    })
    ticker: string;

    @NsdIsString({
        name: 'name',
        maxLength: 255,
        description: 'Volledige naam van het aandeel',
        example: 'Apple Inc',
    })
    name: string;

    @NsdIsString({
        name: 'sector',
        maxLength: 255,
        optional: true,
        description: 'Sector/industrie',
        example: 'Technology',
    })
    sector?: string;

    @IsOptional()
    @IsString()
    @ApiProperty({ example: 'NASDAQ', description: 'Beurs waarop het aandeel genoteerd staat', required: false })
    exchange?: string;

    @IsPositive()
    @NsdIsNumber({
        name: 'currentPrice',
        description: 'Huidige prijs in euro',
        example: 180.50,
    })
    currentPrice: number;
}

export class UpdateStockRequestDto {
    @IsOptional()
    @NsdIsString({ name: 'ticker', optional: true })
    ticker?: string;

    @IsOptional()
    @NsdIsString({ name: 'name', optional: true })
    name?: string;

    @IsOptional()
    @IsString()
    @ApiProperty({ example: 'Technology', required: false })
    sector?: string;

    @IsOptional()
    @IsString()
    @ApiProperty({ example: 'NASDAQ', required: false })
    exchange?: string;

    @IsOptional()
    @IsPositive()
    @NsdIsNumber({ name: 'currentPrice', optional: true })
    currentPrice?: number;
}

export class StockResponseDto {
    @ApiProperty({ example: 1 })
    stockId: number;

    @ApiProperty({ example: 'AAPL' })
    ticker: string;

    @ApiProperty({ example: 'Apple Inc' })
    name: string;

    @ApiProperty({ example: 'Technology', nullable: true })
    sector: string | null;

    @ApiProperty({ example: 'NASDAQ', nullable: true })
    exchange: string | null;

    @ApiProperty({ example: 180.50 })
    currentPrice: number;
}

export class StockListResponseDto {
    @ApiProperty({ type: () => [StockResponseDto] })
    items: StockResponseDto[];
}
