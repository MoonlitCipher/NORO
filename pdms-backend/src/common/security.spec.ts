import { ExecutionContext, HttpException, HttpStatus } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { getSecuritySecret, isOriginAllowed } from './config/security.config';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { RazorpayProvider } from '../payments/providers/razorpay.provider';

function makeConfig(values: Record<string, string | undefined>) {
  return {
    get: jest.fn((key: string, defaultVal?: string) =>
      values[key] !== undefined ? values[key] : defaultVal,
    ),
  } as any;
}

describe('Security Config, RateLimitGuard, and Production Provider Checks', () => {
  it('rejects missing or placeholder secrets in production', () => {
    const prodConfig = makeConfig({
      NODE_ENV: 'production',
      JWT_SECRET: 'super_secret_jwt_access_token_key_for_nextus_pdms_2026_dev',
    });

    expect(() =>
      getSecuritySecret(prodConfig, 'JWT_SECRET', 'fallback_dev_secret'),
    ).toThrow(/Missing or insecure JWT_SECRET/);

    const validProd = makeConfig({
      NODE_ENV: 'production',
      JWT_SECRET: 'prod_very_strong_random_jwt_secret_key_32chars',
    });
    expect(
      getSecuritySecret(validProd, 'JWT_SECRET', 'fallback_dev_secret'),
    ).toBe('prod_very_strong_random_jwt_secret_key_32chars');
  });

  it('enforces CORS origin allowlist in production', () => {
    expect(isOriginAllowed('https://evil.example', ['https://noro.delivery'], true)).toBe(false);
    expect(isOriginAllowed('https://noro.delivery', ['https://noro.delivery'], true)).toBe(true);
    expect(isOriginAllowed('http://localhost:5173', ['https://noro.delivery'], false)).toBe(true);
  });

  it('rejects unconfigured Razorpay createOrder in production', async () => {
    const prodConfig = makeConfig({
      NODE_ENV: 'production',
      RAZORPAY_KEY_ID: 'rzp_test_placeholder_key_id',
      RAZORPAY_KEY_SECRET: 'placeholder_razorpay_key_secret',
    });
    const provider = new RazorpayProvider(prodConfig);

    await expect(
      provider.createOrder({
        amountPaise: 10000,
        currency: 'INR',
        receipt: 'rcpt_1',
      }),
    ).rejects.toThrow(/Razorpay credentials are not configured/);
  });

  it('rate-limits requests exceeding threshold in RateLimitGuard', async () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue({ windowSec: 60, max: 2 }),
    } as unknown as Reflector;
    const guard = new RateLimitGuard(reflector);

    const context = {
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          ip: '10.0.0.5',
          method: 'POST',
          path: '/auth/login',
          route: { path: '/auth/login' },
        }),
      }),
    } as unknown as ExecutionContext;

    await expect(guard.canActivate(context)).resolves.toBe(true);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    await expect(guard.canActivate(context)).rejects.toThrow(
      new HttpException('Too many requests, please try again later.', HttpStatus.TOO_MANY_REQUESTS),
    );
  });
});
