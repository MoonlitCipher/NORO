import { IsNotEmpty, IsString, Length, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ForgotPasswordDto {
  @ApiProperty({ example: '9876543210', description: 'Registered phone number or email' })
  @IsNotEmpty()
  @IsString()
  identifier: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: '9876543210', description: 'Registered phone number or email' })
  @IsNotEmpty()
  @IsString()
  identifier: string;

  @ApiProperty({ example: '482910', description: '6-digit verification code' })
  @IsNotEmpty()
  @IsString()
  @Length(6, 6)
  otp: string;

  @ApiProperty({ example: 'NewPass@123456' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  newPassword: string;
}
