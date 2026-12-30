import { Type } from 'class-transformer';
import { IsInt, IsPositive } from 'class-validator';
export class AssignProjectLandDto {
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  land_id: number;
}
