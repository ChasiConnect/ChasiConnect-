import { IsIn } from 'class-validator';
export class UpdateInvestmentTransactionDto { @IsIn(['pending', 'success', 'failed', 'refunded']) payment_status: string; }
