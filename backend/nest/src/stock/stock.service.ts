// src/stock/stock.service.ts
import { ConflictException, Injectable, Logger, NotFoundException, OnModuleDestroy, OnModuleInit, ServiceUnavailableException } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import { StockRequestDto, StockResponseDto, StockListResponseDto, UpdateStockRequestDto } from './stock.dto';
import { EventsGateway } from '../events/events.gateway';
import { StockRepository } from './stock.repository';
import { StockPriceApiService } from './stock-price-api.service';

@Injectable()
export class StockService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(StockService.name);
    private tickerInterval: NodeJS.Timeout;
    private syncInterval: NodeJS.Timeout;

    constructor(
        private readonly stockRepository: StockRepository,
        private readonly eventsGateway: EventsGateway,
        private readonly stockPriceApiService: StockPriceApiService,
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) {}

    onModuleInit() {
        this.startPriceTicker();
        this.startExternalPriceSync();
    }

    onModuleDestroy() {
        clearInterval(this.tickerInterval);
        clearInterval(this.syncInterval);
    }

    private toResponseDto(item: { stockId: number; ticker: string; name: string; sector?: string | null; exchange?: string | null; currentPrice: number }): StockResponseDto {
        return {
            stockId: item.stockId,
            ticker: item.ticker,
            name: item.name,
            sector: item.sector ?? null,
            exchange: item.exchange ?? null,
            currentPrice: Number(item.currentPrice) / 100,
        };
    }

    private startExternalPriceSync() {
        this.syncInterval = setInterval(async () => {
            const allStocks = await this.stockRepository.findAll();

            for (const stock of allStocks) {
                const realPrice = await this.stockPriceApiService.fetchPrice(stock.ticker);
                if (realPrice !== null) {
                    const priceInCents = Math.round(realPrice * 100);
                    await this.stockRepository.updatePrice(stock.stockId, priceInCents);
                    this.logger.log(`Synced ${stock.ticker}: €${realPrice}`);
                }
            }
        }, 60_000); // every 60 seconds
    }

    private startPriceTicker() {
        this.tickerInterval = setInterval(async () => {
            const allStocks = await this.getAll();

            const updates = allStocks.items.map(stock => ({
                ticker: stock.ticker,
                newPrice: parseFloat((stock.currentPrice * (1 + (Math.random() * 0.01 - 0.005))).toFixed(2)),
                timestamp: new Date().toISOString(),
            }));

            this.eventsGateway.emitStockPriceUpdate(updates);
        }, 2000);
    }

    async getAll(): Promise<StockListResponseDto> {
        const results = await this.stockRepository.findAll();
        return { items: results.map(item => this.toResponseDto(item)) };
    }

    async getById(id: number): Promise<StockResponseDto> {
        const item = await this.stockRepository.findById(id);
        if (!item) throw new NotFoundException(`Stock with ID ${id} not found.`);
        return this.toResponseDto(item);
    }

    async create(dto: StockRequestDto): Promise<StockResponseDto> {
        const existing = await this.stockRepository.findByTicker(dto.ticker);
        if (existing) throw new ConflictException(`A stock with ticker ${dto.ticker} already exists`);

        const newStock = await this.stockRepository.insert({
            ticker: dto.ticker,
            name: dto.name,
            sector: dto.sector,
            exchange: dto.exchange,
            currentPrice: Math.round(dto.currentPrice * 100),
        });

        return this.toResponseDto(newStock);
    }

    async update(id: number, dto: UpdateStockRequestDto): Promise<StockResponseDto> {
        const updateData: Partial<{ ticker: string; name: string; sector: string; exchange: string; currentPrice: number }> = {};
        if (dto.ticker !== undefined) updateData.ticker = dto.ticker;
        if (dto.name !== undefined) updateData.name = dto.name;
        if (dto.sector !== undefined) updateData.sector = dto.sector;
        if (dto.exchange !== undefined) updateData.exchange = dto.exchange;
        if (dto.currentPrice !== undefined) updateData.currentPrice = Math.round(dto.currentPrice * 100);

        const updated = await this.stockRepository.update(id, updateData);
        if (!updated) throw new NotFoundException(`Stock with ID ${id} not found.`);
        return this.toResponseDto(updated);
    }

    async deleteById(id: number): Promise<void> {
        const deleted = await this.stockRepository.delete(id);
        if (!deleted) throw new NotFoundException(`Stock with ID ${id} not found.`);
    }

    async getSentiment(ticker: string): Promise<unknown> {
        const aiUrl = this.configService.get<string>('aiEngine.url') ?? 'http://python-ai:8000';
        try {
            const response = await firstValueFrom(
                this.httpService.get(`${aiUrl}/sentiment/latest/${ticker.toUpperCase()}`)
            );
            return response.data;
        } catch (error) {
            this.logger.error(`Sentiment ophalen mislukt voor ${ticker}: ${(error as Error).message}`);
            throw new ServiceUnavailableException('AI engine is momenteel niet beschikbaar voor sentimentdata');
        }
    }
}
