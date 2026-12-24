import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import * as crypto from 'crypto';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor';

jest.setTimeout(60000);

describe('NORO PDMS End-to-End API Suite', () => {
  let app: INestApplication;
  let customerToken: string;
  let customerRefreshToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ rawBody: true });
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    app.useGlobalInterceptors(new TransformInterceptor());

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Authentication & Sessions', () => {
    it('POST /api/v1/auth/login - fails with invalid credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ identifier: '9876543210', password: 'WrongPassword' })
        .expect(401);

      expect(res.body.statusCode).toBe(401);
    });

    it('POST /api/v1/auth/login - succeeds with seeded customer credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ identifier: '9876543210', password: 'Nextus@123' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      expect(res.body.data.user.role).toBe('CUSTOMER');

      customerToken = res.body.data.accessToken;
      customerRefreshToken = res.body.data.refreshToken;
    });

    it('POST /api/v1/auth/login - succeeds with admin credentials', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ identifier: '9876500000', password: 'Admin@123456' })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('ADMIN');
      adminToken = res.body.data.accessToken;
    });

    it('POST /api/v1/auth/refresh - rotates refresh token', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .send({ refreshToken: customerRefreshToken })
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.refreshToken).toBeDefined();
      // New refresh token should be different from previous
      expect(res.body.data.refreshToken).not.toBe(customerRefreshToken);
    });

    it('POST /api/v1/auth/forgot-password & invalid reset-password - issues VerificationCode OTP cleanly', async () => {
      const forgotRes = await request(app.getHttpServer())
        .post('/api/v1/auth/forgot-password')
        .send({ identifier: '9876543210' })
        .expect(200);

      expect(forgotRes.body.success).toBe(true);
      expect(forgotRes.body.data.message).toContain('6-digit verification code');
      if (process.env.NODE_ENV !== 'production') {
        expect(forgotRes.body.data.devOtp).toMatch(/^\d{6}$/);
      }

      await request(app.getHttpServer())
        .post('/api/v1/auth/reset-password')
        .send({
          identifier: '9876543210',
          otp: '000000',
          newPassword: 'TempPassword123',
        })
        .expect(400);
    });
  });

  describe('Pricing & Quotations', () => {
    it('POST /api/v1/pricing/quote - calculates verified fare', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/pricing/quote')
        .send({
          pickupAddress: 'Parvathipuram, Nagercoil',
          dropAddress: 'Tower Junction, Nagercoil',
          pickupLat: 8.1883,
          pickupLng: 77.4119,
          dropLat: 8.1804,
          dropLng: 77.4334,
          deliverySpeed: 'EXPRESS',
          packageType: 'SMALL_PARCEL',
          packageWeightKg: 1.0,
        })
        .expect(201);

      expect(res.body.success).toBe(true);
      expect(res.body.data.baseFarePaise).toBeDefined();
      expect(res.body.data.totalFarePaise).toBeGreaterThan(0);
      expect(res.body.data.totalFareRupees).toBe(res.body.data.totalFarePaise / 100);
    });
  });

  describe('Orders & Role-Based Authorization', () => {
    it('GET /api/v1/orders/track/PDMS-10246 - public tracking endpoint succeeds', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/orders/track/PDMS-10246')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.trackingNumber).toBe('PDMS-10246');
      expect(res.body.data.events.length).toBeGreaterThan(0);
      expect(res.body.data.partner?.user?.phone).toBeUndefined();
      expect(res.body.data.pickupContactPhone).toBeUndefined();
      expect(res.body.data.dropContactPhone).toBeUndefined();
    });

    it('GET /api/v1/admin/dashboard - rejects unauthenticated requests with 401', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard')
        .expect(401);
    });

    it('GET /api/v1/admin/dashboard - rejects CUSTOMER role with 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${customerToken}`)
        .expect(403);
    });

    it('GET /api/v1/admin/dashboard - allows ADMIN role with 200 OK', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.metrics.totalOrders).toBeGreaterThan(0);
    });
    it('GET /api/v1/health - reports service and database status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health')
        .expect(200);

      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('ok');
      expect(res.body.data.checks.database).toBe('up');
    });

    it('GET /api/v1/dispatch/offers - partner receives direct offer queue', async () => {
      const loginRes = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ identifier: '9876500002', password: 'Nextus@123' })
        .expect(200);

      const partnerToken = loginRes.body.data.accessToken;
      const offersRes = await request(app.getHttpServer())
        .get('/api/v1/dispatch/offers')
        .set('Authorization', `Bearer ${partnerToken}`)
        .expect(200);

      expect(offersRes.body.success).toBe(true);
      expect(Array.isArray(offersRes.body.data)).toBe(true);
    });
  });

  describe('Payments & Webhooks', () => {
    it('POST /api/v1/payments/webhook - rejects missing webhook signature with 401', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .send({
          event: 'payment.success',
          paymentId: 'non-existent',
          status: 'SUCCESS',
        })
        .expect(401);
    });

    it('POST /api/v1/payments/webhook - processes signed webhook event safely', async () => {
      const payload = {
        event: 'payment.success',
        paymentId: 'non-existent',
        status: 'SUCCESS',
      };
      const envSecret = process.env.PAYMENT_WEBHOOK_SECRET;
      const secret =
        envSecret && envSecret.trim().length >= 32
          ? envSecret.trim()
          : 'whsec_dev_nextus_payment_secret_mock_signature_2026';
      const sig = crypto
        .createHmac('sha256', secret)
        .update(JSON.stringify(payload))
        .digest('hex');

      await request(app.getHttpServer())
        .post('/api/v1/payments/webhook')
        .set('x-webhook-signature', sig)
        .send(payload)
        .expect(404); // returns 404 for non-existent payment safely without crashing
    });
  });
});
