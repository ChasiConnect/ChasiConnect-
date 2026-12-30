import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Investment } from './entities/investment.entity.js';
import { CreateInvestmentDto } from './dto/create-investment.dto.js';
import { UpdateInvestmentDto } from './dto/update-investment.dto.js';
import { InvestorProfile } from '../investor-profiles/entities/investor-profile.entity.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';

@Injectable()
export class InvestmentsService {
  constructor(@InjectRepository(Investment) private readonly investments: Repository<Investment>,
    @InjectRepository(InvestorProfile) private readonly profiles: Repository<InvestorProfile>,
    @InjectRepository(FarmingProjects) private readonly projects: Repository<FarmingProjects>,
    private readonly dataSource: DataSource) {}

  async create(dto: CreateInvestmentDto, userId: number) {
    const investor = await this.profiles.findOneBy({ userId });
    if (!investor) throw new NotFoundException('Investor profile not found');
    return this.dataSource.transaction(async (manager) => {
      const project = await manager.findOne(FarmingProjects, {
        where: { id: dto.project_id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!project) throw new NotFoundException('Project not found');
      if (!['approved', 'active'].includes(project.status)) {
        throw new BadRequestException('Project is not open for investment');
      }

      const funding = await manager.getRepository(Investment)
        .createQueryBuilder('investment')
        .select('COALESCE(SUM(investment.amount), 0)', 'total')
        .where('investment.projectId = :projectId', { projectId: project.id })
        .andWhere('investment.status != :cancelled', { cancelled: 'cancelled' })
        .getRawOne<{ total: string }>();
      const fundedCents = Math.round(Number(funding?.total ?? 0) * 100);
      const requestedCents = Math.round(Number(dto.amount) * 100);
      const requiredCents = Math.round(Number(project.required_funding) * 100);
      if (fundedCents + requestedCents > requiredCents) {
        throw new ConflictException('Investment amount exceeds the project funding remaining');
      }

      const investment = manager.create(Investment, {
        investor,
        project,
        amount: String(dto.amount),
        status: 'pending',
        investedAt: new Date(),
      });
      return manager.save(investment);
    });
  }

  findAll(userId: number, isAdmin: boolean) {
    return this.investments.find({ where: isAdmin ? {} : { investor: { userId } }, relations: { investor: true, project: true, transactions: true, returns: true }, order: { id: 'DESC' } });
  }

  async findOne(id: number, userId: number, isAdmin: boolean) {
    const investment = await this.investments.findOne({ where: { id }, relations: { investor: true, project: true, transactions: true, returns: true } });
    if (!investment) throw new NotFoundException('Investment not found');
    if (!isAdmin && investment.investor.userId !== userId) throw new ForbiddenException('Investment does not belong to you');
    return investment;
  }

  async update(id: number, dto: UpdateInvestmentDto) {
    const investment = await this.investments.findOneBy({ id });
    if (!investment) throw new NotFoundException('Investment not found');
    if (dto.status && !['pending', 'confirmed', 'cancelled', 'completed'].includes(dto.status)) throw new BadRequestException('Invalid investment status');
    Object.assign(investment, dto);
    return this.investments.save(investment);
  }

  async cancel(id: number, userId: number) {
    const investment = await this.findOne(id, userId, false);
    if (investment.status !== 'pending') throw new ConflictException('Only pending investments can be cancelled');
    investment.status = 'cancelled';
    return this.investments.save(investment);
  }

  async portfolio(userId: number) {
    const investor = await this.profiles.findOneBy({ userId });
    if (!investor) throw new NotFoundException('Investor profile not found');
    const rows = await this.investments.find({ where: { investor: { id: investor.id } }, relations: { returns: true } });
    const invested = rows.reduce((s, row) => s + Number(row.amount), 0);
    const returned = rows.reduce((s, row) => s + row.returns.filter((r) => r.status === 'paid').reduce((n, r) => n + Number(r.returnAmount), 0), 0);
    const profit = rows.reduce((s, row) => s + row.returns.filter((r) => r.status === 'paid' && r.returnType === 'profit').reduce((n, r) => n + Number(r.returnAmount), 0), 0);
    return { total_investment: invested, total_return: returned, total_profit: profit };
  }

  async projectInvestors(projectId: number, userId: number, role: string) {
    const project = await this.projects.findOne({ where: { id: projectId }, relations: { farmerProfile: true } });
    if (!project) throw new NotFoundException('Project not found');
    if (role === 'Farmer' && project.farmerProfile.user_id !== userId) {
      throw new ForbiddenException('You do not own this farming project');
    }
    const rows = await this.investments.find({
      where: { project: { id: projectId } },
      relations: { investor: true },
      order: { id: 'DESC' },
    });
    const confirmed = rows.filter((row) => ['confirmed', 'completed'].includes(row.status));
    return {
      projectId,
      investorCount: new Set(rows.map((row) => row.investor.id)).size,
      totalConfirmedFunding: (confirmed.reduce((sum, row) => sum + Math.round(Number(row.amount) * 100), 0) / 100).toFixed(2),
      investments: rows.map(({ id, investor, amount, status, investedAt }) => ({
        id, investorId: investor.id, amount, status, investedAt,
      })),
    };
  }
}
