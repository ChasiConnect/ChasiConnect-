import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvestmentTransaction } from './entities/investment-transaction.entity.js';
import { Investment } from '../investments/entities/investment.entity.js';
import { CreateInvestmentTransactionDto } from './dto/create-investment-transaction.dto.js';
import { UpdateInvestmentTransactionDto } from './dto/update-investment-transaction.dto.js';
@Injectable()
export class InvestmentTransactionsService {
  constructor(@InjectRepository(InvestmentTransaction) private readonly transactions: Repository<InvestmentTransaction>, @InjectRepository(Investment) private readonly investments: Repository<Investment>) {}
  async create(dto: CreateInvestmentTransactionDto, userId: number) {
    const investment = await this.investments.findOne({ where: { id: dto.investment_id }, relations: { investor: true } });
    if (!investment) throw new NotFoundException('Investment not found');
    if (investment.investor.userId !== userId) throw new ForbiddenException('Investment does not belong to you');
    return this.transactions.save(this.transactions.create({ investment, amount: String(dto.amount), paymentMethod: dto.payment_method, paymentStatus: 'pending', transactionDate: new Date(dto.transaction_date), transactionReference: `CC-${Date.now()}-${Math.random().toString(36).slice(2, 10)}` }));
  }
  findAll(userId: number, admin: boolean) { return this.transactions.find({ where: admin ? {} : { investment: { investor: { userId } } }, relations: { investment: { investor: true } }, order: { id: 'DESC' } }); }
  async findByInvestment(investmentId: number, userId: number, admin: boolean) {
    const investment = await this.investments.findOne({ where: { id: investmentId }, relations: { investor: true } });
    if (!investment) throw new NotFoundException('Investment not found');
    if (!admin && investment.investor.userId !== userId) throw new ForbiddenException('Investment does not belong to you');
    return this.transactions.find({ where: { investment: { id: investmentId } }, order: { id: 'DESC' } });
  }
  async findOne(id: number, userId: number, admin: boolean) {
    const row = await this.transactions.findOne({ where: { id }, relations: { investment: { investor: true } } });
    if (!row) throw new NotFoundException('Transaction not found');
    if (!admin && row.investment.investor.userId !== userId) throw new ForbiddenException('Transaction does not belong to you');
    return row;
  }
  async update(id: number, dto: UpdateInvestmentTransactionDto) {
    const row = await this.findOne(id, 0, true);
    row.paymentStatus = dto.payment_status;
    await this.transactions.save(row);
    if (dto.payment_status === 'success') {
      await this.investments.update({ id: row.investment.id }, { status: 'confirmed' });
    }
    return row;
  }

  forInvestment(investmentId: number, userId: number) {
    return this.findByInvestment(investmentId, userId, false);
  }
}
