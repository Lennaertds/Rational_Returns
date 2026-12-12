// src/transaction/transaction.controller.ts

import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Put,
    Query,
    HttpStatus,
    HttpCode,
    ParseIntPipe,
    UseGuards,
} from '@nestjs/common';
import { AuthGuard } from 'src/auth/guards';
import {
    ApiTags,
    ApiBearerAuth,
    ApiResponse,
    ApiParam,
    ApiOperation,
} from '@nestjs/swagger';
import { TransactionService } from './transaction.service';
import {
    CreateTransactionRequestDto,
    UpdateTransactionRequestDto,
    TransactionListResponseDto,
    TransactionResponseDto,
} from './transaction.dto';
import { CurrentUser } from '../auth/decorators/currentUser.decorator';
import { Session } from '../types/auth';
import { PaginationQueryDto } from '../common/dto/pagination.dto';

@ApiTags('Transactions')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('transactions')
export class TransactionController {
    constructor(private readonly transactionService: TransactionService) { }

    @Get()
    @ApiOperation({ summary: 'Haal alle transacties op van de ingelogde gebruiker' })
    @ApiResponse({ status: 200, description: 'Lijst van transacties', type: TransactionListResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    async getAllTransactions(
        @CurrentUser() user: Session,
        @Query() _query: PaginationQueryDto,
    ): Promise<TransactionListResponseDto> {
        return this.transactionService.getAll(user.userId);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Haal een transactie op basis van ID op' })
    @ApiParam({ name: 'id', type: Number, description: 'Unieke ID van de transactie', example: 1 })
    @ApiResponse({ status: 200, description: 'De gevonden transactie', type: TransactionResponseDto })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot deze transactie' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden: Transactie met dit ID bestaat niet' })
    async getTransactionById(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<TransactionResponseDto> {
        return this.transactionService.getById(id, user.userId);
    }

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @ApiOperation({ summary: 'Maak een nieuwe transactie aan (Kopen of Verkopen) voor een eigen portfolio' })
    @ApiResponse({ status: 201, description: 'Transactie succesvol aangemaakt', type: TransactionResponseDto })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer of onvoldoende saldo' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Portfolio behoort niet toe aan de ingelogde gebruiker' })
    @ApiResponse({ status: 404, description: 'Not Found: Portfolio of aandeel niet gevonden' })
    async createTransaction(
        @CurrentUser() user: Session,
        @Body() createDto: CreateTransactionRequestDto,
    ): Promise<TransactionResponseDto> {
        return this.transactionService.create(createDto, user.userId);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Werk een transactie bij (hoeveelheid of prijs)' })
    @ApiParam({ name: 'id', type: Number, description: 'Unieke ID van de transactie', example: 1 })
    @ApiResponse({ status: 200, description: 'Transactie succesvol bijgewerkt', type: TransactionResponseDto })
    @ApiResponse({ status: 400, description: 'Bad Request: Ongeldige invoer' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot deze transactie' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden' })
    async updateTransaction(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
        @Body() updateDto: UpdateTransactionRequestDto,
    ): Promise<TransactionResponseDto> {
        return this.transactionService.update(id, updateDto, user.userId);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Verwijder een transactie op basis van ID' })
    @ApiParam({ name: 'id', type: Number, description: 'Unieke ID van de transactie om te verwijderen', example: 1 })
    @ApiResponse({ status: 204, description: 'Transactie succesvol verwijderd (No Content)' })
    @ApiResponse({ status: 401, description: 'Unauthorized' })
    @ApiResponse({ status: 403, description: 'Forbidden: Geen toegang tot deze transactie' })
    @ApiResponse({ status: 404, description: 'Niet Gevonden' })
    async deleteTransaction(
        @CurrentUser() user: Session,
        @Param('id', ParseIntPipe) id: number,
    ): Promise<void> {
        await this.transactionService.deleteById(id, user.userId);
    }
}