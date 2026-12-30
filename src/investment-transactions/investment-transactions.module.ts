import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvestmentTransactionsController } from './investment-transactions.controller.js';
import { InvestmentTransactionsService } from './investment-transactions.service.js';
import { InvestmentTransaction } from './entities/investment-transaction.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { InvestmentTransactionsByInvestmentController } from './investment-transactions-by-investment.controller.js';
@Module({ imports: [TypeOrmModule.forFeature([InvestmentTransaction, Investment])], controllers: [InvestmentTransactionsController, InvestmentTransactionsByInvestmentController], providers: [InvestmentTransactionsService] })
export class InvestmentTransactionsModule {}
