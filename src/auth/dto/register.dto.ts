import { IsEmail, IsIn, IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @ApiProperty({ example: 'Najmul Nahid' })
  full_name: string;

  @IsEmail()
  @ApiProperty({ example: 'farmer@gmail.com' })
  email: string;

  @MinLength(6)
  @ApiProperty({ example: 'Nahid123' })
    @Matches(/^(?=.*[A-Z])(?=.*\d).+$/, {
    message: 'Password must contain at least one uppercase letter and one number',
  })
  password: string;
  @ApiProperty({ example: '01712345678' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[0-9]{8,15}$/, {
    message: 'Phone must contain 8 to 15 digits and may start with +',
  })
  phone: string;
  @ApiProperty({ example: 'Farmer' })
  @IsIn(['Farmer', 'Investor', 'Landowner'])
  role: string;
}
