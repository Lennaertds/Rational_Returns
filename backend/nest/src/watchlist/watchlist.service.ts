// src/watchlist/watchlist.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { WatchlistRepository, WatchlistRow } from './watchlist.repository';
import { CreateWatchlistRequestDto, UpdateWatchlistRequestDto, WatchlistResponseDto } from './watchlist.dto';

@Injectable()
export class WatchlistService {
    constructor(private readonly watchlistRepository: WatchlistRepository) { }

    async findAllByUser(userId: number) {
        return this.watchlistRepository.findAllByUser(userId);
    }

    async create(userId: number, dto: CreateWatchlistRequestDto): Promise<WatchlistRow> {
        return this.watchlistRepository.insert({ userId, name: dto.name, description: dto.description });
    }

    async findById(userId: number, watchlistId: number): Promise<WatchlistRow> {
        const list = await this.watchlistRepository.findByIdAndUser(watchlistId, userId);
        if (!list) throw new NotFoundException('Watchlist niet gevonden');
        return list;
    }

    async update(userId: number, watchlistId: number, dto: UpdateWatchlistRequestDto): Promise<WatchlistResponseDto> {
        const updated = await this.watchlistRepository.update(watchlistId, userId, {
            ...(dto.name !== undefined && { name: dto.name }),
            ...(dto.description !== undefined && { description: dto.description }),
        });
        if (!updated) throw new NotFoundException('Watchlist niet gevonden');
        return updated as WatchlistResponseDto;
    }

    async remove(userId: number, watchlistId: number): Promise<void> {
        const deleted = await this.watchlistRepository.delete(watchlistId, userId);
        if (!deleted) throw new NotFoundException('Watchlist niet gevonden');
    }

    async findStocksInList(userId: number, watchlistId: number) {
        const list = await this.watchlistRepository.findByIdAndUser(watchlistId, userId);
        if (!list) throw new NotFoundException('Watchlist niet gevonden');
        return this.watchlistRepository.findStocksInList(watchlistId);
    }

    async addStockToWatchlist(userId: number, watchlistId: number, stockId: number) {
        const list = await this.watchlistRepository.findByIdAndUser(watchlistId, userId);
        if (!list) throw new NotFoundException('Watchlist niet gevonden');

        const stock = await this.watchlistRepository.findStockInList(watchlistId, stockId);
        if (!stock) throw new NotFoundException('Aandeel niet gevonden');

        return this.watchlistRepository.addStock(watchlistId, stockId);
    }

    async removeStockFromWatchlist(userId: number, watchlistId: number, stockId: number): Promise<void> {
        const list = await this.watchlistRepository.findByIdAndUser(watchlistId, userId);
        if (!list) throw new NotFoundException('Watchlist niet gevonden');

        const removed = await this.watchlistRepository.removeStock(watchlistId, stockId);
        if (!removed) throw new NotFoundException('Aandeel niet gevonden in deze watchlist.');
    }
}
