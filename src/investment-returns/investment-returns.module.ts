import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvestmentReturnsController } from './investment-returns.controller.js';
import { InvestmentReturnsService } from './investment-returns.service.js';
import { InvestmentReturn } from './entities/investment-return.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';
import { Harvest } from '../farmer/harvests/entities/harvests.entity.js';
import { InvestmentReturnsByInvestmentController } from './investment-returns-by-investment.controller.js';
import { ProjectReturnsDistributionController } from './project-returns-distribution.controller.js';
@Module({ imports: [TypeOrmModule.forFeature([InvestmentReturn, Investment, FarmingProjects, Harvest])], controllers: [InvestmentReturnsController, InvestmentReturnsByInvestmentController, ProjectReturnsDistributionController], providers: [InvestmentReturnsService] })
export class InvestmentReturnsModule {}
