import { Module } from '@nestjs/common';
import { FarmingProjectsService } from './farming_projects.service.js';
import { FarmingProjectsController } from './farming_projects.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FarmingProjects } from './entities/farming_projects.entity.js';
import { FarmerProfile } from '../farmer_profiles/entities/farmer_profile.entity.js';
import { LandsModule } from '../../landowner/lands/lands.module.js';
import { ActivityLogsModule } from '../../activity-logs/activity-logs.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([FarmingProjects, FarmerProfile]), LandsModule, ActivityLogsModule],
  controllers: [FarmingProjectsController],
  providers: [FarmingProjectsService],
})
export class FarmingProjectsModule {}
