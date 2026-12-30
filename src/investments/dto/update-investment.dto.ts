import { IsIn, IsOptional } from 'class-validator';
export class UpdateInvestmentDto {
  @IsOptional() @IsIn(['pending', 'confirmed', 'cancelled', 'completed']) status?: string;
}
