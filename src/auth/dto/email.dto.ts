import { IsEmail, IsString, MinLength } from 'class-validator';
export class EmailDto { @IsEmail() email: string; }
export class VerifyEmailDto { @IsString() @MinLength(32) token: string; }
export class ResetPasswordDto {
  @IsString() @MinLength(32) token: string;
  @IsString() @MinLength(8) password: string;
}
