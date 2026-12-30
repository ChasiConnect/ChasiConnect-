import { IsOptional, IsUrl } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateLandImageDto {
  @ApiPropertyOptional({ example: 'https://example.com/images/updated.jpg' })
  @IsOptional()
  @IsUrl({}, { message: 'image_url must be a valid URL' })
  image_url?: string;
}
