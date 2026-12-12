// src/drizzle/seed-data.ts
import { SeedPortfolio, SeedTransaction, SeedUser, SeedStock, SeedBot, SeedWatchlist } from "./seed-types";

export const SEED_USERS: SeedUser[] = [
    {
        firstName: 'Test',
        lastName: "User",
        email: "test@user.com",
        roles: ['user'],
        avatarUrl: '/uploads/avatars/Goofy.png',
    },
    {
        firstName: 'Test',
        lastName: 'Admin',
        email: 'test@admin.com',
        roles: ['admin'],
        avatarUrl: '/uploads/avatars/Mickey_Mouse.png',
    },
];

export const SEED_STOCKS: SeedStock[] = [
    { ticker: 'MSFT', name: 'Microsoft Corp', currentPrice: 42000, industry: 'Technology' },
    { ticker: 'AAPL', name: 'Apple Inc', currentPrice: 18050, industry: 'Technology' },
    { ticker: 'GOOG', name: 'Google Alphabet', currentPrice: 25000, industry: 'Technology' },
];

export const SEED_BOTS: SeedBot[] = [
    { name: 'TrendFollower-1', strategyType: 'MA_CROSSOVER', isActive: 'true', userEmail: 'test@admin.com' }
];

export const SEED_PORTFOLIOS: SeedPortfolio[] = [
    { name: 'Tech Portfolio', userEmail: 'test@admin.com', currentBalance: 500000, botName: 'TrendFollower-1' },
    { name: 'Safe Haven', userEmail: 'test@user.com', currentBalance: 250000 }
];

export const SEED_WATCHLISTS: SeedWatchlist[] = [
    { name: 'My Tech Favorites', userEmail: 'test@admin.com', stockTickers: ['MSFT', 'AAPL'], description: 'Top tech picks' }
];

export const SEED_TRANSACTIONS: SeedTransaction[] = [
    {
        portfolioName: 'Tech Portfolio',
        stockTicker: 'MSFT',
        type: 'BUY',
        quantity: 5,
        priceAtExecution: 42000,
    },
    {
        portfolioName: 'Tech Portfolio',
        stockTicker: 'AAPL',
        type: 'BUY',
        quantity: 10,
        priceAtExecution: 18050,
    },
    {
        portfolioName: 'Safe Haven',
        stockTicker: 'GOOG',
        type: 'BUY',
        quantity: 2,
        priceAtExecution: 25000,
    },
];