// src/stock/stock-price-api.service.ts
import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';

export interface ExternalStockQuote {
    c: number;  // current price
    d: number;  // change
    dp: number; // percent change
}

@Injectable()
export class StockPriceApiService {
    private readonly logger = new Logger(StockPriceApiService.name);
    private readonly apiKey: string | undefined;
    private readonly baseUrl = 'https://finnhub.io/api/v1';

    constructor(
        private readonly httpService: HttpService,
        private readonly configService: ConfigService,
    ) {
        this.apiKey = this.configService.get<string>('STOCK_API_KEY');

        if (!this.apiKey) {
            this.logger.warn('STOCK_API_KEY is not set — external price sync disabled');
        }
    }

    async fetchPrice(ticker: string): Promise<number | null> {
        if (!this.apiKey) return null;

        try {
            const response = await firstValueFrom(
                this.httpService.get<ExternalStockQuote>(
                    `${this.baseUrl}/quote`,
                    { params: { symbol: ticker, token: this.apiKey } },
                ),
            );

            const currentPrice = response.data?.c;
            if (!currentPrice || currentPrice <= 0) return null;

            return currentPrice;
        } catch (error) {
            this.logger.error(`Failed to fetch price for ${ticker}: ${error.message}`);
            return null;
        }
    }
}
