import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterCustomerDto } from './dto/register-customer.dto';
import { RegisterPartnerDto } from './dto/register-partner.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto';
import { KycStatus, Role } from '@prisma/client';
import { AuditService } from '../audit/audit.service';
import { getSecuritySecret } from '../common/config/security.config';

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 10;

@Injectable()
export class AuthService {
  private async hashPassword(password: string): Promise<string> {
    return await bcrypt.hash(password, SALT_ROUNDS);
  }

  private async verifyPassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return await bcrypt.compare(password, hash);
  }

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private auditService: AuditService,
  ) {}

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private async generateTokens(user: { id: string; phone: string; role: Role }) {
    const payload = { sub: user.id, phone: user.phone, role: user.role };
    const expiresIn = this.configService.get<string>('JWT_EXPIRATION', '15m');

    const accessToken = this.jwtService.sign(payload, {
      secret: getSecuritySecret(
        this.configService,
        'JWT_SECRET',
        'super_secret_jwt_access_token_key_for_nextus_pdms_2026_dev',
      ),
      expiresIn,
    });

    const refreshTokenRaw = crypto.randomBytes(40).toString('hex');
    const refreshTokenHash = this.hashToken(refreshTokenRaw);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refreshTokenHash,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken: refreshTokenRaw,
      expiresIn: 3600,
    };
  }

  async login(loginDto: LoginDto, ipAddress?: string, userAgent?: string) {
    const { identifier, password } = loginDto;

    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: identifier },
          { email: identifier },
        ],
      },
      include: {
        partnerProfile: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid phone/email or password');
    }

    if (user.status === 'SUSPENDED') {
      throw new UnauthorizedException('Account has been suspended. Please contact support.');
    }

    const isMatch = await this.verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Invalid phone/email or password');
    }

    const tokens = await this.generateTokens(user);

    await this.auditService.log({
      actorId: user.id,
      action: 'USER_LOGIN',
      ipAddress,
      userAgent,
    });

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
      },
    };
  }

  async registerCustomer(dto: RegisterCustomerDto) {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: dto.phone },
          { email: dto.email },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('Phone or email already registered');
    }

    const passwordHash = await this.hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        name: dto.name,
        role: Role.CUSTOMER,
        status: 'ACTIVE',
      },
    });

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
    };
  }

  async registerPartner(dto: RegisterPartnerDto) {
    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: dto.phone },
          { email: dto.email },
        ],
      },
    });

    if (existing) {
      throw new ConflictException('Phone or email already registered');
    }

    const passwordHash = await this.hashPassword(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        phone: dto.phone,
        passwordHash,
        name: dto.name,
        role: Role.PARTNER,
        status: 'ACTIVE',
      },
    });

    await this.prisma.partnerProfile.create({
      data: {
        userId: user.id,
        kycStatus: KycStatus.PENDING,
        isAvailable: false,
      },
    });

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
    };
  }

  async refresh(refreshTokenRaw: string) {
    if (!refreshTokenRaw) {
      return null;
    }

    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: this.hashToken(refreshTokenRaw) },
    });

    if (!storedToken || storedToken.revokedAt) {
      return null;
    }

    const user = await this.prisma.user.findUnique({
      where: { id: storedToken.userId },
    });

    if (!user || user.status === 'SUSPENDED') {
      return null;
    }

    return this.generateTokens({ id: user.id, phone: user.phone, role: user.role });
  }

  async logout(userId: string, refreshTokenRaw?: string) {
    if (refreshTokenRaw) {
      await this.prisma.refreshToken.updateMany({
        where: { tokenHash: this.hashToken(refreshTokenRaw), userId },
        data: { revokedAt: new Date() },
      });
    }

    await this.auditService.log({
      actorId: userId,
      action: 'USER_LOGOUT',
    });

    return { success: true };
  }

  async getCurrentUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        partnerProfile: true,
      },
    });

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      name: user.name,
      role: user.role,
      status: user.status,
    };
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const isMatch = await this.verifyPassword(dto.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const newHash = await this.hashPassword(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { passwordHash: newHash },
      });

      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    });

    return { success: true };
  }

  async requestPasswordReset(dto: ForgotPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: dto.identifier },
          { email: dto.identifier },
        ],
      },
    });

    if (!user) {
      return { sent: false };
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');

    await this.prisma.verificationCode.create({
      data: {
        userId: user.id,
        identifier: dto.identifier,
        purpose: 'PASSWORD_RESET',
        codeHash,
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });

    // In production, send OTP via webhook/email
    // await this.configService.get('OTP_WEBHOOK_URL');

    const result: any = {
      sent: true,
      message: 'A 6-digit verification code has been sent to your registered contact.',
    };
    if (process.env.NODE_ENV !== 'production') {
      result.devOtp = code;
    }
    return result;
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { phone: dto.identifier },
          { email: dto.identifier },
        ],
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const verification = await this.prisma.verificationCode.findFirst({
      where: {
        userId: user.id,
        identifier: dto.identifier,
        purpose: 'PASSWORD_RESET',
        codeHash: crypto.createHash('sha256').update(dto.otp).digest('hex'),
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (!verification) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    const newHash = await this.hashPassword(dto.newPassword);

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: user.id },
        data: { passwordHash: newHash },
      });

      await tx.verificationCode.update({
        where: { id: verification.id },
        data: { usedAt: new Date() },
      });
    });

    return { success: true };
  }
}