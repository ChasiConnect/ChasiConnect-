import { Type } from 'class-transformer';
import { IsIn, IsInt, IsNumber, Min } from 'class-validator';
export class CreateInvestmentReturnDto {
  @Type(() => Number) @IsInt() @Min(1) investment_id: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) return_amount: number;
  @IsIn(['profit', 'principal']) return_type: string;
}
