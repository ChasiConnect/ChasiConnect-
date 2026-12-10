
import { IsIn, IsOptional } from 'class-validator';
import { APP_ROLES } from '../../common/decorators/roles.decorator.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class UserQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(Object.values(APP_ROLES))
  role?: string;

  @IsOptional()
  @IsIn(['active', 'inactive', 'suspended'])
  status?: string;
}