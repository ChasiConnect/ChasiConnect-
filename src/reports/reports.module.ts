
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller.js';
import { ReportsService } from './reports.service.js';
import { Report } from './entities/report.entity.js';
import { User } from '../users/entities/user.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Report, User, FarmingProjects])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
