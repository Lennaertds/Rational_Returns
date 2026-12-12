// src/watchlist/watchlist.controller.ts
import {
    Controller,
    Get,
    Post,
    Put,
    Delete,
    Param,
    Body,
    HttpStatus,
    HttpCode,
    UseGuards,
    ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiResponse, ApiParam, ApiOperation } from '@nestjs/swagger';
import { WatchlistService } from './watchlist.service';
import {
    CreateWatchlistRequestDto,
    UpdateWatchlistRequestDto,
    WatchlistResponseDto,
    WatchlistsListResponseDto,
    WatchlistListResponseDto,
} from './watchlist.dto';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { Session } from '../types/auth';
import { AuthGuard } from '../auth/guards/auth.guard';

@ApiTags('Watchlists')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('watchlists')
export class WatchlistController {
    constructor(private readonly watchlistService: WatchlistService) { }

    @Get()
    @ApiOperation({ summary: 'Geef alle watchlists van de ingelogde gebruiker' })
    @ApiResponse({ status: 200, description: 'Lijst van watchlists', type: WatchlistsListResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async getMyWatchlists(@CurrentUser() user: Session): Promise<WatchlistsListResponseDto> {
        const lists = await this.watchlistService.findAllByUser(user.userId);
        return { items: lists as WatchlistResponseDto[] };
    }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Maak een nieuwe watchlist aan' })
    @ApiResponse({ status: 201, description: 'Watchlist succesvol aangemaakt', type: WatchlistResponseDto })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async createWatchlist(
        @CurrentUser() user: Session,
        @Body() dto: CreateWatchlistRequestDto,
    ): Promise<WatchlistResponseDto> {
        return this.watchlistService.create(user.userId, dto) as Promise<WatchlistResponseDto>;
    }

    @Get(':id')
    @ApiOperation({ summary: 'Haal een specifieke watchlist op' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiResponse({ status: 200, description: 'De gevonden watchlist', type: WatchlistResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Watchlist niet gevonden' })
    async getWatchlistById(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
    ): Promise<WatchlistResponseDto> {
        return this.watchlistService.findById(user.userId, watchlistId) as Promise<WatchlistResponseDto>;
    }

    @Put(':id')
    @ApiOperation({ summary: 'Werk een watchlist bij' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiResponse({ status: 200, description: 'Watchlist succesvol bijgewerkt', type: WatchlistResponseDto })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Watchlist niet gevonden' })
    async updateWatchlist(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
        @Body() dto: UpdateWatchlistRequestDto,
    ): Promise<WatchlistResponseDto> {
        return this.watchlistService.update(user.userId, watchlistId, dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een watchlist' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiResponse({ status: 204, description: 'Watchlist succesvol verwijderd' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Watchlist niet gevonden' })
    async deleteWatchlist(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
    ): Promise<void> {
        return this.watchlistService.remove(user.userId, watchlistId);
    }

    @Get(':id/stocks')
    @ApiOperation({ summary: 'Geef alle aandelen in een specifieke watchlist' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiResponse({ status: 200, description: 'Aandelen in de watchlist', type: WatchlistListResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Watchlist niet gevonden of niet van jou' })
    async getStocksInList(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
    ) {
        const stocks = await this.watchlistService.findStocksInList(user.userId, watchlistId);
        return { items: stocks };
    }

    @Post(':id/stocks/:stockId')
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Voeg een aandeel toe aan een watchlist' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiParam({ name: 'stockId', type: Number, description: 'ID van het aandeel', example: 2 })
    @ApiResponse({ status: 201, description: 'Aandeel succesvol toegevoegd aan de watchlist' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Watchlist of aandeel niet gevonden' })
    async addStock(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
        @Param('stockId', ParseIntPipe) stockId: number,
    ) {
        return this.watchlistService.addStockToWatchlist(user.userId, watchlistId, stockId);
    }

    @Delete(':id/stocks/:stockId')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een aandeel uit een watchlist' })
    @ApiParam({ name: 'id', type: Number, description: 'ID van de watchlist', example: 1 })
    @ApiParam({ name: 'stockId', type: Number, description: 'ID van het aandeel', example: 2 })
    @ApiResponse({ status: 204, description: 'Aandeel succesvol verwijderd uit de watchlist' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 404, description: 'Not Found: Aandeel niet gevonden in deze watchlist' })
    async removeStock(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) watchlistId: number,
        @Param('stockId', ParseIntPipe) stockId: number,
    ) {
        return this.watchlistService.removeStockFromWatchlist(user.userId, watchlistId, stockId);
    }
}
