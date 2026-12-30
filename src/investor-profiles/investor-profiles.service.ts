import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvestorProfile } from './entities/investor-profile.entity.js';
import { CreateInvestorProfileDto } from './dto/create-investor-profile.dto.js';
import { UpdateInvestorProfileDto } from './dto/update-investor-profile.dto.js';
import { PaginationQueryDto } from '../common/dto/pagination-query.dto.js';
import { paginate } from '../common/dto/pagination-query.dto.js';
@Injectable()
export class InvestorProfilesService {
  constructor(@InjectRepository(InvestorProfile) private readonly profiles: Repository<InvestorProfile>) {}
  async create(dto: CreateInvestorProfileDto, userId: number) {
    if (await this.profiles.existsBy({ userId })) throw new ConflictException('Investor profile already exists');
    return this.profiles.save(this.profiles.create({ ...dto, userId }));
  }
  async findAll(query: PaginationQueryDto) {
    const [data, total] = await this.profiles.findAndCount({
      relations: { user: true },
      order: { id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return paginate([data, total], query.page, query.limit);
  }
  async findOne(id: number, userId?: number, admin = false) {
    const row = await this.profiles.findOne({ where: { id }, relations: { user: true } });
    if (!row) throw new NotFoundException('Investor profile not found');
    if (!admin && row.userId !== userId) throw new ForbiddenException('You can only access your own profile');
    return row;
  }
  async findMine(userId: number) { const row = await this.profiles.findOneBy({ userId }); if (!row) throw new NotFoundException('Investor profile not found'); return row; }
  async portfolio(userId: number) {
    const row = await this.profiles.findOne({ where: { userId }, relations: { investments: { returns: true } } });
    if (!row) throw new NotFoundException('Investor profile not found');
    const investments = row.investments ?? [];
    return {
      total_investment: investments.reduce((sum, investment) => sum + Number(investment.amount), 0),
      total_return: investments.reduce((sum, investment) => sum + investment.returns.filter((item) => item.status === 'paid').reduce((n, item) => n + Number(item.returnAmount), 0), 0),
      total_profit: investments.reduce((sum, investment) => sum + investment.returns.filter((item) => item.status === 'paid' && item.returnType === 'profit').reduce((n, item) => n + Number(item.returnAmount), 0), 0),
    };
  }
  async update(id: number, dto: UpdateInvestorProfileDto, userId: number) { const row = await this.findOne(id, userId); Object.assign(row, dto); return this.profiles.save(row); }
}
