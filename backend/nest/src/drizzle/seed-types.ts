// src/drizzle/seed-types.ts

export interface SeedUser {
    firstName: string;
    lastName: string;
    email: string;
    roles: string[];
    avatarUrl?: string;
}

export interface SeedBot {
    name: string;
    strategyType: string;
    isActive: string;
    userEmail: string;
}

export interface SeedPortfolio {
    name: string;
    userEmail: string;
    currentBalance: number;
    botName?: string;
}

export interface SeedStock {
    ticker: string;
    name: string;
    currentPrice: number;
    industry: string;
}

export interface SeedWatchlist {
    name: string;
    description?: string;
    userEmail: string;
    stockTickers: string[];
}

export interface SeedTransaction {
    portfolioName: string;
    stockTicker: string;
    type: 'BUY' | 'SELL';
    quantity: number;
    priceAtExecution: number;
}