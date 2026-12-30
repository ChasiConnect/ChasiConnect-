import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvestmentReturn } from './entities/investment-return.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { CreateInvestmentReturnDto } from './dto/create-investment-return.dto.js';
import { UpdateInvestmentReturnDto } from './dto/update-investment-return.dto.js';
import { FarmingProjects } from '../farmer/farming_projects/entities/farming_projects.entity.js';
import { Harvest } from '../farmer/harvests/entities/harvests.entity.js';
@Injectable()
export class InvestmentReturnsService {
  constructor(@InjectRepository(InvestmentReturn) private readonly returns: Repository<InvestmentReturn>, @InjectRepository(Investment) private readonly investments: Repository<Investment>) {}
  async create(dto: CreateInvestmentReturnDto) { const investment = await this.investments.findOneBy({ id: dto.investment_id }); if (!investment) throw new NotFoundException('Investment not found'); return this.returns.save(this.returns.create({ investment, returnAmount: String(dto.return_amount), returnType: dto.return_type, status: 'pending', paidAt: null })); }
  findAll(userId: number, admin: boolean) { return this.returns.find({ where: admin ? {} : { investment: { investor: { userId } } }, relations: { investment: { investor: true } }, order: { id: 'DESC' } }); }
  async findByInvestment(investmentId: number, userId: number, admin: boolean) {
    const investment = await this.investments.findOne({ where: { id: investmentId }, relations: { investor: true } });
    if (!investment) throw new NotFoundException('Investment not found');
    if (!admin && investment.investor.userId !== userId) throw new ForbiddenException('Investment does not belong to you');
    return this.returns.find({ where: { investment: { id: investmentId } }, order: { id: 'DESC' } });
  }
  async findOne(id: number, userId: number, admin: boolean) { const row = await this.returns.findOne({ where: { id }, relations: { investment: { investor: true } } }); if (!row) throw new NotFoundException('Return not found'); if (!admin && row.investment.investor.userId !== userId) throw new ForbiddenException('Return does not belong to you'); return row; }
  async update(id: number, dto: UpdateInvestmentReturnDto) {
    const row = await this.returns.findOneBy({ id });
    if (!row) throw new NotFoundException('Return not found');
    if (row.status === 'paid' && dto.status !== 'paid') {
      throw new ConflictException('A paid return cannot be changed to another status');
    }
    if (dto.status) {
      row.status = dto.status;
      if (dto.status === 'paid') row.paidAt = new Date();
    }
    return this.returns.save(row);
  }

  async distribute(projectId: number) {
    return this.returns.manager.transaction(async (manager) => {
      const project = await manager.findOne(FarmingProjects, {
        where: { id: projectId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!project) throw new NotFoundException('Project not found');

      const harvests = await manager.getRepository(Harvest).find({
        where: { project: { id: projectId } },
      });
      const proceeds = harvests.reduce(
        (sum, harvest) => sum + Number(harvest.sold_quantity) * Number(harvest.selling_price_per_unit),
        0,
      );
      if (proceeds <= 0) throw new BadRequestException('Project has no realized harvest proceeds');

      const investors = await manager.getRepository(Investment).find({
        where: { project: { id: projectId }, status: 'confirmed' },
        relations: { returns: true },
      });
      const principal = investors.reduce((sum, investment) => sum + Number(investment.amount), 0);
      if (!principal) throw new BadRequestException('Project has no confirmed investments');
      if (investors.some((investment) => investment.returns.length > 0)) {
        throw new ConflictException('Returns have already been distributed for this project');
      }

      const returnedPrincipal = Math.min(proceeds, principal);
      const profit = Math.max(proceeds - principal, 0);
      const entries = investors.flatMap((investment) => {
        const share = Number(investment.amount) / principal;
        const items: Partial<InvestmentReturn>[] = [{
          investment,
          returnAmount: (returnedPrincipal * share).toFixed(2),
          returnType: 'principal',
          status: 'pending',
          paidAt: null,
        }];
        const profitShare = profit * share;
        if (profitShare > 0) {
          items.push({
            investment,
            returnAmount: profitShare.toFixed(2),
            returnType: 'profit',
            status: 'pending',
            paidAt: null,
          });
        }
        return items;
      });

      return manager.save(InvestmentReturn, entries);
    });
  }
}
