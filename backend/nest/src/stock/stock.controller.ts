// src/stock/stock.controller.ts

import { Controller, Get, Param, Post, Body, Put, Delete, UsePipes, ValidationPipe, HttpCode, HttpStatus, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse, ApiParam, ApiBody, ApiOperation } from '@nestjs/swagger';
import { StockService } from './stock.service';
import { StockRequestDto, UpdateStockRequestDto, StockResponseDto, StockListResponseDto } from './stock.dto';
import { AuthGuard } from 'src/auth/guards';
import { Roles } from '../auth/decorators/roles.decorator';
import { Role } from '../auth/roles';

@UsePipes(new ValidationPipe({ transform: true }))
@ApiTags('Stocks')
@UseGuards(AuthGuard)
@ApiBearerAuth()
@Controller('stocks')
export class StockController {
    constructor(private readonly stockService: StockService) { }

    // 1. GET /stocks (Alle aandelen)
    @Get()
    @ApiOperation({ summary: 'Haal een lijst van alle aandelen op' })
    @ApiResponse({ status: 200, description: 'Lijst van aandelen', type: StockListResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async getAll(): Promise<StockListResponseDto> {
        return await this.stockService.getAll();
    }

    // 2. GET /stocks/:id (Specifiek aandeel)
    @Get(':id')
    @ApiOperation({ summary: 'Haal een aandeel op basis van ID op' })
    @ApiParam({
        name: 'id',
        type: Number,
        description: 'Unieke ID van het aandeel',
        example: 1,
    })
    @ApiResponse({ status: 200, description: 'Het gevonden aandeel', type: StockResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden: Aandeel met dit ID bestaat niet' })
    async getById(@Param('id', ParseIntPipe) id: number): Promise<StockResponseDto> {
        return await this.stockService.getById(id);
    }

    // 3. POST /stocks (Nieuw aandeel aanmaken)
    @Post()
    @Roles(Role.ADMIN)
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Maak een nieuw aandeel aan' })
    @ApiResponse({
        status: 201,
        description: 'Aandeel succesvol aangemaakt',
        type: StockResponseDto,
    })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer (validatie mislukt)' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Enkel admins kunnen aandelen aanmaken' })
    @ApiResponse({ status: 409, description: 'Conflict: Ticker bestaat al' })
    async create(@Body() dto: StockRequestDto): Promise<StockResponseDto> {
        return await this.stockService.create(dto);
    }

    // 4. PUT /stocks/:id (Aandeel updaten)
    @Put(':id')
    @Roles(Role.ADMIN)
    @ApiOperation({ summary: 'Werk een bestaand aandeel bij op basis van ID' })
    @ApiParam({
        name: 'id',
        type: Number,
        description: 'Unieke ID van het aandeel om bij te werken',
        example: 1,
    })
    @ApiResponse({
        status: 200,
        description: 'Aandeel succesvol bijgewerkt',
        type: StockResponseDto,
    })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Enkel admins kunnen aandelen bijwerken' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden' })
    async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateStockRequestDto): Promise<StockResponseDto> {
        return await this.stockService.update(id, dto);
    }

    // 5. DELETE /stocks/:id (Aandeel verwijderen)
    @Delete(':id')
    @Roles(Role.ADMIN)
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een aandeel op basis van ID' })
    @ApiParam({ name: 'id', type: Number })
    async deleteById(@Param('id', ParseIntPipe) id: number): Promise<void> {
        return await this.stockService.deleteById(id);
    }

    // 6. GET /stocks/:ticker/sentiment (Proxy naar FastAPI AI engine)
    @Get(':ticker/sentiment')
    @ApiOperation({ summary: 'Laatste sentimentscore voor een ticker — opgehaald uit FastAPI' })
    @ApiParam({ name: 'ticker', type: String, example: 'AAPL' })
    getSentiment(@Param('ticker') ticker: string): Promise<unknown> {
        return this.stockService.getSentiment(ticker);
    }
}