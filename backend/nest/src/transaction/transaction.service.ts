// src/transaction/transaction.service.ts
import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CreateTransactionRequestDto, UpdateTransactionRequestDto, TransactionListResponseDto, TransactionResponseDto } from './transaction.dto';
import { PortfolioService } from '../portfolio/portfolio.service';
import { PositionRepository } from '../portfolio/position.repository';
import { StockService } from '../stock/stock.service';
import { TransactionRepository } from './transaction.repository';

@Injectable()
export class TransactionService {
    constructor(
        private readonly transactionRepository: TransactionRepository,
        private readonly portfolioService: PortfolioService,
        private readonly positionRepository: PositionRepository,
        private readonly stockService: StockService,
    ) { }

    private mapToResponseDto(item: any): TransactionResponseDto {
        return {
            transactionId: item.transactionId,
            type: item.type,
            source: item.source,
            quantity: item.quantity,
            priceAtExecution: Number(item.priceAtExecution) / 100,
            portfolioId: item.portfolioId,
            stockId: item.stockId,
            reasoningLogId: item.reasoningLogId ?? null,
            executedAt: item.executedAt,
        };
    }

    async getAll(userId?: number): Promise<TransactionListResponseDto> {
        const items = userId
            ? await this.transactionRepository.findAllByUser(userId)
            : await this.transactionRepository.findAll();
        return { items: items.map(i => this.mapToResponseDto(i)) };
    }

    async getById(id: number, requestingUserId?: number): Promise<TransactionResponseDto> {
        const item = await this.transactionRepository.findById(id);
        if (!item) throw new NotFoundException(`Transaction ${id} niet gevonden`);
        if (requestingUserId && item.portfolio?.userId !== requestingUserId) {
            throw new ForbiddenException('Geen toegang tot deze transactie');
        }
        return this.mapToResponseDto(item);
    }

    async create(dto: CreateTransactionRequestDto, requestingUserId?: number): Promise<TransactionResponseDto> {
        await this.portfolioService.getById(dto.portfolioId, requestingUserId);
        await this.stockService.getById(dto.stockId);

        const priceInCents = Math.round(dto.priceAtExecution * 100);

        // Bereken gerealiseerde P&L bij SELL (voor opslag in transactions)
        let realizedPnLCents: number | undefined;
        if (dto.type === 'SELL') {
            const position = await this.positionRepository.findOne(dto.portfolioId, dto.stockId);
            if (position) {
                realizedPnLCents = (priceInCents - position.avgEntryPriceCents) * dto.quantity;
            }
        }

        const newTransaction = await this.transactionRepository.insert({
            portfolioId: dto.portfolioId,
            stockId: dto.stockId,
            type: dto.type,
            source: dto.source ?? 'MANUAL',
            quantity: dto.quantity,
            priceAtExecution: priceInCents,
            reasoningLogId: dto.reasoningLogId,
            realizedPnLCents,
        });

        // Cashsaldo bijwerken
        const totalCents = dto.quantity * priceInCents;
        const balanceDelta = dto.type === 'BUY' ? -(totalCents / 100) : totalCents / 100;
        await this.portfolioService.updateBalance(dto.portfolioId, balanceDelta);

        // Positie bijwerken (positions tabel)
        if (dto.type === 'BUY') {
            await this.positionRepository.applyBuy(dto.portfolioId, dto.stockId, dto.quantity, priceInCents);
        } else {
            await this.positionRepository.applySell(dto.portfolioId, dto.stockId, dto.quantity);
        }

        return this.getById(newTransaction.transactionId);
    }

    async update(id: number, dto: UpdateTransactionRequestDto, requestingUserId?: number): Promise<TransactionResponseDto> {
        const old = await this.getById(id, requestingUserId);

        const oldPriceInCents = Math.round(old.priceAtExecution * 100);
        const oldEffect = old.quantity * oldPriceInCents / 100 * (old.type === 'BUY' ? -1 : 1);

        const newQuantity = dto.quantity ?? old.quantity;
        const newPriceInCents = dto.priceAtExecution != null
            ? Math.round(dto.priceAtExecution * 100)
            : oldPriceInCents;
        const newEffect = newQuantity * newPriceInCents / 100 * (old.type === 'BUY' ? -1 : 1);
        const balanceDelta = newEffect - oldEffect;

        await this.transactionRepository.update(id, {
            ...(dto.quantity != null && { quantity: dto.quantity }),
            ...(dto.priceAtExecution != null && { priceAtExecution: newPriceInCents }),
        });

        if (balanceDelta !== 0) {
            await this.portfolioService.updateBalance(old.portfolioId, balanceDelta);
        }

        return this.getById(id);
    }

    async deleteById(id: number, requestingUserId?: number): Promise<void> {
        await this.getById(id, requestingUserId);
        const deleted = await this.transactionRepository.delete(id);
        if (!deleted) throw new NotFoundException(`Transactie ${id} niet gevonden`);
    }
}
