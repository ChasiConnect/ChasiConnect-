
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateReportDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  subject?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  description?: string;
}