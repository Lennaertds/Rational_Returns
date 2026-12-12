// src/portfolio/portfolio.controller.ts

import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse, ApiParam, ApiOperation } from '@nestjs/swagger';
import { PortfolioService } from './portfolio.service';
import { CreatePortfolioRequestDto, PortfolioListResponseDto, PortfolioResponseDto, UpdatePortfolioRequestDto, PortfolioPerformanceResponseDto, PositionsListResponseDto } from './portfolio.dto';
import { AuthGuard } from 'src/auth/guards';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { Session } from '../types/auth';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Portfolios')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('portfolios')
export class PortfolioController {
    constructor(private readonly portfolioService: PortfolioService) { }

    // 1. GET /portfolios (Portefeuilles van de ingelogde gebruiker)
    @Get()
    @ApiOperation({ summary: 'Haal alle portefeuilles op van de ingelogde gebruiker' })
    @ApiResponse({ status: 200, description: 'Lijst van portefeuilles', type: PortfolioListResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async getAllPortfolios(
        @CurrentUser() user: Session,
        @Query() _query: PaginationQueryDto,
    ): Promise<PortfolioListResponseDto> {
        return this.portfolioService.getAll(user.userId);
    }

    // 2. GET /portfolios/:id (Specifieke portefeuille)
    @Get(':id')
    @ApiOperation({ summary: 'Haal een portefeuille op basis van ID op' })
    @ApiParam({ name: 'id', type: Number, description: 'Unieke ID van de portefeuille', example: 1 })
    @ApiResponse({ status: 200, description: 'De gevonden portefeuille', type: PortfolioResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot dit portfolio' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden: Portefeuille met dit ID bestaat niet' })
    async getPortfolioById(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<PortfolioResponseDto> {
        return this.portfolioService.getById(id, user.userId);
    }

    // 3. POST /portfolios (Nieuwe portefeuille aanmaken)
    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Maak een nieuwe portefeuille aan voor de ingelogde gebruiker' })
    @ApiResponse({
        status: 201,
        description: 'Portefeuille succesvol aangemaakt',
        type: PortfolioResponseDto,
    })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer (validatie mislukt)' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async createPortfolio(
        @CurrentUser() user: Session,
        @Body() createPortfolioDto: CreatePortfolioRequestDto,
    ): Promise<PortfolioResponseDto> {
        return await this.portfolioService.create(createPortfolioDto, user.userId);
    }

    // 4. PUT /portfolios/:id (Portefeuille updaten)
    @Put(':id')
    @ApiOperation({ summary: 'Werk een bestaande portefeuille bij op basis van ID' })
    @ApiParam({
        name: 'id',
        type: Number,
        description: 'Unieke ID van de portefeuille om bij te werken',
        example: 1,
    })
    @ApiResponse({ status: 200, description: 'Portefeuille succesvol bijgewerkt', type: PortfolioResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot dit portfolio' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden' })
    async updatePortfolio(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
        @Body() updatePortfolioDto: UpdatePortfolioRequestDto,
    ): Promise<PortfolioResponseDto> {
        return this.portfolioService.update(id, updatePortfolioDto, user.userId);
    }

    // 5. GET /portfolios/:id/positions (actuele openstaande posities)
    @Get(':id/positions')
    @ApiOperation({ summary: 'Actuele openstaande posities van een portfolio met live marktwaarde en P&L' })
    @ApiParam({ name: 'id', type: Number })
    @ApiResponse({ status: 200, type: PositionsListResponseDto })
    getPositions(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<PositionsListResponseDto> {
        return this.portfolioService.getPositions(id, user.userId);
    }

    // 6. GET /portfolios/:id/performance (P&L-curve)
    @Get(':id/performance')
    @ApiOperation({ summary: 'P&L-curve van een portfolio op basis van dagelijkse snapshots' })
    @ApiParam({ name: 'id', type: Number })
    getPerformance(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<PortfolioPerformanceResponseDto> {
        return this.portfolioService.getPerformance(id, user.userId);
    }

    // 6. DELETE /portfolios/:id (Portefeuille verwijderen)
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een portefeuille op basis van ID' })
    @ApiParam({
        name: 'id',
        type: Number,
        description: 'Unieke ID van de portefeuille om te verwijderen',
        example: 1,
    })
    @ApiResponse({ status: 204, description: 'Portefeuille succesvol verwijderd (No Content)' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot dit portfolio' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden' })
    async deletePortfolio(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<void> {
        await this.portfolioService.deleteById(id, user.userId);
    }
}