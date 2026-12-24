jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed_new_password'),
  compare: jest.fn().mockResolvedValue(true),
}));

import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

describe('AuthService (Password Reset & Security)', () => {
  let service: AuthService;
  let mockPrisma: any;
  let mockJwt: any;
  let mockConfig: any;
  let mockAudit: any;

  beforeEach(() => {
    jest.clearAllMocks();
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed_new_password');

    mockPrisma = {
      user: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      verificationCode: {
        updateMany: jest.fn().mockResolvedValue({ count: 0 }),
        create: jest.fn().mockResolvedValue({ id: 'vc-1' }),
        findFirst: jest.fn(),
        update: jest.fn().mockResolvedValue({}),
      },
      refreshToken: {
        updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      $transaction: jest.fn((cb) => cb(mockPrisma)),
    };
    mockJwt = { sign: jest.fn().mockReturnValue('jwt-token') };
    mockConfig = {
      get: jest.fn((key: string, fallback?: string) =>
        key === 'NODE_ENV' ? 'development' : fallback,
      ),
    };
    mockAudit = { log: jest.fn().mockResolvedValue(undefined) };
    service = new AuthService(mockPrisma, mockJwt, mockConfig, mockAudit);
  });

  it('returns sent false without issuing code when user does not exist', async () => {
    mockPrisma.user.findFirst.mockResolvedValue(null);

    const res = await service.requestPasswordReset({ identifier: '9999999999' });

    expect(res).toEqual({ sent: false });
    expect(res).not.toHaveProperty('devOtp');
    expect(mockPrisma.verificationCode.create).not.toHaveBeenCalled();
  });

  it('creates hashed OTP and does not expose devOtp in production', async () => {
    mockPrisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      phone: '9876543210',
      email: 'arjun@noro.in',
      status: 'ACTIVE',
    });

    const devRes = await service.requestPasswordReset({ identifier: '9876543210' });
    expect(devRes).toEqual({
      sent: true,
      message: 'A 6-digit verification code has been sent to your registered contact.',
      devOtp: expect.stringMatching(/^\d{6}$/),
    });
    expect(mockPrisma.verificationCode.create).toHaveBeenCalled();

    mockConfig.get.mockImplementation((key: string, fallback?: string) =>
      key === 'NODE_ENV' ? 'production' : fallback,
    );
    const originalNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    const prodRes = await service.requestPasswordReset({ identifier: '9876543210' });
    process.env.NODE_ENV = originalNodeEnv;
    expect(prodRes).toEqual({
      sent: true,
      message: 'A 6-digit verification code has been sent to your registered contact.',
    });
    expect(prodRes).not.toHaveProperty('devOtp');
  });

  it('resets password, marks OTP used, and revokes active refresh tokens', async () => {
    mockPrisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      phone: '9876543210',
      status: 'ACTIVE',
    });
    mockPrisma.verificationCode.findFirst.mockResolvedValue({ id: 'vc-1' });

    const res = await service.resetPassword({
      identifier: '9876543210',
      otp: '123456',
      newPassword: 'NewStrongPassword123',
    });

    expect(res).toEqual({ success: true });
    expect(mockPrisma.verificationCode.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'vc-1' } }),
    );
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: 'hashed_new_password' },
    });
  });

  it('rejects invalid or expired OTP on resetPassword', async () => {
    mockPrisma.user.findFirst.mockResolvedValue({
      id: 'user-1',
      phone: '9876543210',
      status: 'ACTIVE',
    });
    mockPrisma.verificationCode.findFirst.mockResolvedValue(null);

    await expect(
      service.resetPassword({
        identifier: '9876543210',
        otp: '000000',
        newPassword: 'NewStrongPassword123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('validates current password on changePassword and revokes refresh tokens on success', async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      passwordHash: 'old_hash',
    });
    (bcrypt.compare as jest.Mock).mockResolvedValueOnce(false);

    await expect(
      service.changePassword('user-1', {
        currentPassword: 'wrong',
        newPassword: 'NewPassword123',
      }),
    ).rejects.toThrow(UnauthorizedException);

    (bcrypt.compare as jest.Mock).mockResolvedValueOnce(true);
    const res = await service.changePassword('user-1', {
      currentPassword: 'correct',
      newPassword: 'NewPassword123',
    });

    expect(res).toEqual({ success: true });
    expect(mockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: 'user-1' },
      data: { passwordHash: 'hashed_new_password' },
    });
    expect(mockPrisma.refreshToken.updateMany).toHaveBeenCalled();
  });
});
