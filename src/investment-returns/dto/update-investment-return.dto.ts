import { IsIn } from 'class-validator';
export class UpdateInvestmentReturnDto { @IsIn(['pending', 'paid', 'cancelled']) status: string; }
