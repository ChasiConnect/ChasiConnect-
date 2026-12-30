import { IsEmail, Matches, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @IsEmail()
  @ApiProperty({ example: 'farmer@gmail.com' })
  email: string;

  @MinLength(6)
  @ApiProperty({ example: 'Nahid123' })
  password: string;
}
