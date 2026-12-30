import { IsOptional, IsString, Length } from 'class-validator';
export class CreateInvestorProfileDto {
  @IsString() @Length(1, 500) address: string;
  @IsOptional() @IsString() @Length(1, 100) occupation?: string;
  @IsOptional() @IsString() @Length(1, 150) investment_interest?: string;
  @IsOptional() @IsString() bio?: string;
}
