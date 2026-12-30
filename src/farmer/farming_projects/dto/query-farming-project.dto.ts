import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';

const PROJECT_STATUSES = ['pending', 'approved', 'active', 'rejected', 'open'] as const;

export class QueryFarmingProjectDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(PROJECT_STATUSES)
  status?: (typeof PROJECT_STATUSES)[number];

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}
