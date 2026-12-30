import { IsIn } from 'class-validator';

export class UpdateFarmerProfileVerificationDto {
  @IsIn(['verified', 'rejected'])
  status: 'verified' | 'rejected';
}
