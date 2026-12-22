import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentsService } from './payments.service';
import { RazorpayProvider } from './providers/razorpay.provider';
import { PrismaService } from '../prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import { AuditService } from '../audit/audit.service';
import { PaymentMethod, PaymentStatus, OrderStatus, RefundStatus } from '@prisma/client';

describe('PaymentsService & RazorpayProvider', () => {
  let service: PaymentsService;
  let razorpayProvider: RazorpayProvider;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      order: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      payment: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      refund: {
        create: jest.fn(),
      },
      deliveryEvent: {
        create: jest.fn(),
      },
      notification: {
        create: jest.fn(),
      },
      $transaction: jest.fn((callback) => callback(prisma)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentsService,
        RazorpayProvider,
        { provide: PrismaService, useValue: prisma },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string, def?: string) => {
              if (key === 'NODE_ENV') return 'test';
              if (key === 'PAYMENT_WEBHOOK_SECRET') return 'test_webhook_secret_key_32_chars_min';
              return def;
            }),
          },
        },
        {
          provide: AuditService,
          useValue: { log: jest.fn().mockResolvedValue(true) },
        },
      ],
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
    razorpayProvider = module.get<RazorpayProvider>(RazorpayProvider);
  });

  it('creates payment intent with gateway order', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'ord-123',
      customerId: 'cust-1',
      fareTotalPaise: 16000,
      currency: 'INR',
      trackingNumber: 'PDMS-99999',
    });

    prisma.payment.create.mockImplementation(({ data }: any) => ({
      id: 'pay-123',
      ...data,
    }));

    const result: any = await service.createIntent('cust-1', {
      orderId: 'ord-123',
      method: PaymentMethod.UPI,
    });

    expect(result.id).toBe('pay-123');
    expect(result.amountPaise).toBe(16000);
    expect(result.provider).toBe('RAZORPAY');
    expect(result.gatewayOrderId).toBeDefined();
  });

  it('verifies payment and updates order', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-123',
      orderId: 'ord-123',
      amountPaise: 16000,
      method: PaymentMethod.UPI,
      status: PaymentStatus.PENDING,
      providerTxnId: 'order_rzp_mock',
      order: {
        id: 'ord-123',
        customerId: 'cust-1',
        status: OrderStatus.PLACED,
      },
    });

    prisma.payment.update.mockResolvedValue({
      id: 'pay-123',
      status: PaymentStatus.SUCCESS,
    });

    const verified = await service.verifyPayment('cust-1', {
      paymentId: 'pay-123',
      providerTxnId: 'order_rzp_mock',
      signature: crypto
        .createHmac('sha256', 'noro_razorpay_secret_dev_2026')
        .update('order_rzp_mock|order_rzp_mock')
        .digest('hex'),
    });

    expect(verified.status).toBe(PaymentStatus.SUCCESS);
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: 'ord-123' },
      data: { status: OrderStatus.PLACED },
    });
  });

  it('rejects refund if payment was not successful', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-failed',
      status: PaymentStatus.FAILED,
      amountPaise: 16000,
      order: { id: 'ord-123' },
      refunds: [],
    });

    await expect(
      service.refund('admin-1', {
        paymentId: 'pay-failed',
        amountPaise: 16000,
        reason: 'Order cancelled',
      }),
    ).rejects.toThrow('Only successful payments can be refunded');
  });

  it('rejects invalid signature in verifyPayment even in test mode', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-123',
      orderId: 'ord-123',
      amountPaise: 16000,
      method: PaymentMethod.UPI,
      status: PaymentStatus.PENDING,
      providerTxnId: 'order_rzp_mock',
      order: { id: 'ord-123', customerId: 'cust-1', status: OrderStatus.PLACED },
    });

    await expect(
      service.verifyPayment('cust-1', {
        paymentId: 'pay-123',
        providerTxnId: 'pay_rzp_12345',
        signature: 'forged_signature',
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects webhook with missing or invalid signature and accepts valid HMAC', async () => {
    const payload = { event: 'payment.success', paymentId: 'pay-123', status: 'SUCCESS' };

    await expect(service.handleWebhook('', payload)).rejects.toThrow(UnauthorizedException);
    await expect(service.handleWebhook('invalid-sig', payload)).rejects.toThrow(
      UnauthorizedException,
    );

    const rawBody = JSON.stringify(payload);
    const validSig = crypto
      .createHmac('sha256', 'test_webhook_secret_key_32_chars_min')
      .update(rawBody)
      .digest('hex');

    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-123',
      orderId: 'ord-123',
      status: PaymentStatus.PENDING,
      providerTxnId: 'order_rzp_mock',
    });

    const res = await service.handleWebhook(validSig, payload, rawBody);
    expect(res).toEqual({ received: true });
  });

  it('processes partial refund without prematurely marking payment REFUNDED', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      id: 'pay-123',
      orderId: 'ord-123',
      amountPaise: 16000,
      method: PaymentMethod.UPI,
      status: PaymentStatus.SUCCESS,
      providerTxnId: 'pay_rzp_123',
      order: { id: 'ord-123', customerId: 'cust-1', trackingNumber: 'PDMS-1' },
      refunds: [{ amountPaise: 6000, status: RefundStatus.PROCESSED }],
    });

    prisma.refund.create.mockImplementation(({ data }: any) => ({ id: 'ref-2', ...data }));

    await expect(
      service.refund('admin-1', {
        paymentId: 'pay-123',
        amountPaise: 11000,
        reason: 'Over refund',
      }),
    ).rejects.toThrow(BadRequestException);

    const partial = await service.refund('admin-1', {
      paymentId: 'pay-123',
      amountPaise: 5000,
      reason: 'Partial refund',
    });

    expect(partial.amountPaise).toBe(5000);
    expect(prisma.payment.update).not.toHaveBeenCalled();
  });
});
