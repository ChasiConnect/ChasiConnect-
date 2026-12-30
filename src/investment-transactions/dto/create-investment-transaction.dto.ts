import { Type } from 'class-transformer';
import { IsDateString, IsInt, IsNumber, IsString, Length, Min } from 'class-validator';
export class CreateInvestmentTransactionDto {
  @Type(() => Number) @IsInt() @Min(1) investment_id: number;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) amount: number;
  @IsString() @Length(1, 50) payment_method: string;
  @IsString() @Length(1, 100) transaction_reference: string;
  @IsDateString() transaction_date: string;
}
