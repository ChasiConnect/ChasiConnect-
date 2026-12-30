import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvestmentsController } from './investments.controller.js';
import { InvestmentsService } from './investments.service.js';
import { Investment } from './entities/investment.entity.js';
import { InvestorProfile } from '../investor-profiles/entities/investor-profile.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';
import { ProjectInvestmentsController } from './project-investments.controller.js';
@Module({ imports: [TypeOrmModule.forFeature([Investment, InvestorProfile, FarmingProjects])], controllers: [InvestmentsController, ProjectInvestmentsController], providers: [InvestmentsService] })
export class InvestmentsModule {}
