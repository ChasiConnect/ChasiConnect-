import { PartialType, OmitType } from '@nestjs/mapped-types';
import { CreateFarmingProjectDto } from './create-farmer_projects.dto.js';

export class UpdateFarmingProjectDto extends PartialType(OmitType(CreateFarmingProjectDto, ['land_id'] as const)) {}
