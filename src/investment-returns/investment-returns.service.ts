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
  async update(id: number, dto: UpdateInvestmentReturnDto) { const row = await this.returns.findOneBy({ id }); if (!row) throw new NotFoundException('Return not found'); if (dto.status) { row.status = dto.status; if (dto.status === 'paid') row.paidAt = new Date(); } return this.returns.save(row); }

  async distribute(projectId: number) {
    const project = await this.investments.manager.findOne(FarmingProjects, { where: { id: projectId } });
    if (!project) throw new NotFoundException('Project not found');
    const harvests = await this.investments.manager.getRepository(Harvest).find({ where: { project: { id: projectId } } });
    const proceeds = harvests.reduce((sum, h) => sum + Number(h.sold_quantity) * Number(h.selling_price_per_unit), 0);
    if (proceeds <= 0) throw new BadRequestException('Project has no realized harvest proceeds');
    const investors = await this.investments.find({ where: { project: { id: projectId }, status: 'confirmed' }, relations: { returns: true } });
    const principal = investors.reduce((sum, inv) => sum + Number(inv.amount), 0);
    if (!principal) throw new BadRequestException('Project has no confirmed investments');
    if (investors.some((inv) => inv.returns.length > 0)) throw new ConflictException('Returns have already been distributed for this project');
    const returnedPrincipal = Math.min(proceeds, principal);
    const profit = Math.max(proceeds - principal, 0);
    const entries = investors.flatMap((inv) => {
      const share = Number(inv.amount) / principal;
      const items = [{ investment: inv, returnAmount: (returnedPrincipal * share).toFixed(2), returnType: 'principal', status: 'pending', paidAt: null }];
      const profitShare = profit * share;
      if (profitShare > 0) items.push({ investment: inv, returnAmount: profitShare.toFixed(2), returnType: 'profit', status: 'pending', paidAt: null });
      return items;
    });
    return this.returns.manager.transaction(async (manager) => manager.save(InvestmentReturn, entries));
  }

  forInvestment(investmentId: number, userId: number) {
    return this.findByInvestment(investmentId, userId, false);
  }

  distributeAfterHarvest(projectId: number) {
    return this.distribute(projectId);
  }
}
