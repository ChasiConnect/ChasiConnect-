import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { Report } from '../reports/entities/report.entity.js';
@Injectable()
export class AdminDashboardService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>, @InjectRepository(FarmingProjects) private readonly projects: Repository<FarmingProjects>, @InjectRepository(Investment) private readonly investments: Repository<Investment>, @InjectRepository(Report) private readonly reports: Repository<Report>) {}
  async summary() { return { total_users: await this.users.count(), total_projects: await this.projects.count(), total_investments: await this.investments.count(), pending_projects: await this.projects.countBy({ status: 'pending' }), pending_reports: await this.reports.countBy({ status: 'pending' }) }; }
}
