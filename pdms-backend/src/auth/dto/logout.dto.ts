import { IsOptional, IsString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class LogoutDto {
  @ApiPropertyOptional({ description: 'Specific refresh token to revoke; omit to revoke all active sessions' })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
