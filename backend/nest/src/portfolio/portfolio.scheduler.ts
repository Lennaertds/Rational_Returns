// src/portfolio/portfolio.scheduler.ts
//
// Dagelijkse cron-job die een portfolio-snapshot opslaat voor elke actieve portfolio.
// Draait elke dag om middernacht (00:00).
// Vereist: ScheduleModule.forRoot() in AppModule.
//
// De snapshot bevat:
//   cashBalanceCents    — huidige cashsaldo (portfolios.currentBalance)
//   investedValueCents  — marktwaarde van alle openstaande posities
//   totalValueCents     — cash + invested
//   totalPnLCents       — ongerealiseerde P&L (marktwaarde - kostprijs)

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PortfolioRepository } from './portfolio.repository';
import { PortfolioSnapshotRepository } from './portfolio-snapshot.repository';
import { PositionRepository } from './position.repository';

@Injectable()
export class PortfolioScheduler {
    private readonly logger = new Logger(PortfolioScheduler.name);

    constructor(
        private readonly portfolioRepository: PortfolioRepository,
        private readonly snapshotRepository: PortfolioSnapshotRepository,
        private readonly positionRepository: PositionRepository,
    ) {}

    @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
    async snapshotAllPortfolios(): Promise<void> {
        this.logger.log('Dagelijkse portfolio snapshot gestart...');

        const allPortfolios = await this.portfolioRepository.findAll();
        const today = new Date().toISOString().split('T')[0]; // 'YYYY-MM-DD'
        let successCount = 0;

        for (const portfolio of allPortfolios) {
            try {
                const positions = await this.positionRepository.findByPortfolioWithStock(portfolio.portfolioId);

                const cashBalanceCents = portfolio.currentBalance;
                const investedValueCents = positions.reduce(
                    (sum, pos) => sum + pos.quantity * pos.stock.currentPrice,
                    0,
                );
                const totalCostCents = positions.reduce(
                    (sum, pos) => sum + pos.totalCostCents,
                    0,
                );
                const totalValueCents = cashBalanceCents + investedValueCents;
                const totalPnLCents = investedValueCents - totalCostCents;

                await this.snapshotRepository.insert({
                    portfolioId: portfolio.portfolioId,
                    snapshotDate: today,
                    totalValueCents,
                    cashBalanceCents,
                    investedValueCents,
                    totalPnLCents,
                });

                successCount++;
            } catch (err) {
                this.logger.error(
                    `Snapshot mislukt voor portfolio ${portfolio.portfolioId}: ${(err as Error).message}`
                );
            }
        }

        this.logger.log(`Snapshot voltooid: ${successCount}/${allPortfolios.length} portfolios opgeslagen`);
    }
}
