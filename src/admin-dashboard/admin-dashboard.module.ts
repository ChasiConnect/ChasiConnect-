import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminDashboardController } from './admin-dashboard.controller.js';
import { AdminDashboardService } from './admin-dashboard.service.js';
import { User } from '../users/entities/user.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { Report } from '../reports/entities/report.entity.js';
@Module({ imports: [TypeOrmModule.forFeature([User, FarmingProjects, Investment, Report])], controllers: [AdminDashboardController], providers: [AdminDashboardService] })
export class AdminDashboardModule {}
