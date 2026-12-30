import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvestmentReturnsController } from './investment-returns.controller.js';
import { InvestmentReturnsService } from './investment-returns.service.js';
import { InvestmentReturn } from './entities/investment-return.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
@Module({ imports: [TypeOrmModule.forFeature([InvestmentReturn, Investment])], controllers: [InvestmentReturnsController], providers: [InvestmentReturnsService] })
export class InvestmentReturnsModule {}
