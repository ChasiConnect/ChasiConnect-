import { IsOptional, IsString, Matches, MinLength } from 'class-validator';
export class UpdateUserDto {
  @IsOptional() @IsString() full_name?: string;
  @IsOptional() @IsString() @Matches(/^\+?[0-9]{8,15}$/) phone?: string;
  @IsOptional() @IsString() @MinLength(8) @Matches(/^(?=.*[A-Z])(?=.*\d).+$/) password?: string;
}
