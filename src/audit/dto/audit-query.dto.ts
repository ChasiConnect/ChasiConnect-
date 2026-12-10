import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class AuditQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(['CREATE', 'UPDATE', 'DELETE'])
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  entity?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  user_id?: number;
}