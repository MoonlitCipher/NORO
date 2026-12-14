import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeliveryEventType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  RefundStatus,
} from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentIntentDto, ProcessRefundDto, VerifyPaymentDto } from './dto/payment.dto';
import { AuditService } from '../audit/audit.service';
import { RazorpayProvider } from './providers/razorpay.provider';
import { getSecuritySecret } from '../common/config/security.config';

@Injectable()
export class PaymentsService {
  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    private auditService: AuditService,
    private razorpayProvider: RazorpayProvider,
  ) {}

  async createIntent(customerId: string, dto: CreatePaymentIntentDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.customerId !== customerId) {
      throw new UnauthorizedException('Access denied to this order');
    }

    // Check if idempotency key was already used
    if (dto.idempotencyKey) {
      const existing = await this.prisma.payment.findUnique({
        where: { idempotencyKey: dto.idempotencyKey },
      });
      if (existing) {
        return existing;
      }
    }

    const idempotencyKey =
      dto.idempotencyKey || `pay-${Date.now()}-${Math.floor(Math.random() * 100000)}`;

    const gatewayOrder = await this.razorpayProvider.createOrder({
      amountPaise: order.fareTotalPaise,
      currency: order.currency || 'INR',
      receipt: `rcpt_${order.trackingNumber}`,
      notes: { orderId: order.id, customerId },
    });

    const payment = await this.prisma.payment.create({
      data: {
        orderId: order.id,
        amountPaise: order.fareTotalPaise,
        currency: order.currency,
        method: dto.method,
        status: dto.method === PaymentMethod.CASH ? PaymentStatus.PENDING : PaymentStatus.PENDING,
        provider: 'RAZORPAY',
        providerTxnId: gatewayOrder.gatewayOrderId,
        idempotencyKey,
      },
    });

    return {
      ...payment,
      gatewayOrderId: gatewayOrder.gatewayOrderId,
      razorpayKeyId: gatewayOrder.keyId,
    };
  }

  async verifyPayment(userId: string, dto: VerifyPaymentDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
      include: { order: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      return payment; // Idempotent return
    }

    // Verify signature using Razorpay provider
    const isValid = this.razorpayProvider.verifySignature({
      gatewayOrderId: payment.providerTxnId || 'unknown',
      providerPaymentId: dto.providerTxnId,
      signature: dto.signature,
    });

    if (!isValid) {
      throw new BadRequestException('Invalid payment signature');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const pay = await tx.payment.update({
        where: { id: dto.paymentId },
        data: {
          status: PaymentStatus.SUCCESS,
          providerTxnId: dto.providerTxnId,
          signature: dto.signature,
          paidAt: new Date(),
        },
      });

      // Transition order status if needed
      if (payment.order.status === OrderStatus.PLACED) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.PLACED },
        });
      }

      await tx.deliveryEvent.create({
        data: {
          orderId: payment.orderId,
          eventType: DeliveryEventType.PAYMENT_RECEIVED,
          title: 'Payment Successful',
          description: `Received ₹${payment.amountPaise / 100} via ${payment.method}`,
        },
      });

      await tx.notification.create({
        data: {
          userId: payment.order.customerId,
          title: 'Payment Successful',
          message: `Your payment of ₹${payment.amountPaise / 100} was successful.`,
          type: 'PAYMENT',
          metadata: { orderId: payment.orderId, paymentId: payment.id },
        },
      });

      return pay;
    });

    await this.auditService.log({
      actorId: userId,
      action: 'PAYMENT_VERIFIED',
      entity: 'Payment',
      entityId: payment.id,
      details: { amount: payment.amountPaise / 100, txnId: dto.providerTxnId },
    });

    return updated;
  }

  async handleWebhook(signature: string, payload: any, rawBody?: string) {
    if (!signature) {
      throw new UnauthorizedException('Missing webhook signature');
    }

    const secret = getSecuritySecret(
      this.configService,
      'PAYMENT_WEBHOOK_SECRET',
      'whsec_dev_nextus_payment_secret_mock_signature_2026',
    );

    // Verify HMAC SHA-256 signature in constant time
    const stringToVerify = rawBody || JSON.stringify(payload);
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(stringToVerify)
      .digest('hex');

    const sigBuffer = Buffer.from(signature, 'utf8');
    const expectedBuffer = Buffer.from(expectedSignature, 'utf8');
    if (
      sigBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(sigBuffer, expectedBuffer)
    ) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    const rzpEntity = payload?.payload?.payment?.entity;
    const paymentId = payload?.paymentId as string | undefined;
    const providerTxnId =
      (payload?.providerTxnId as string | undefined) || rzpEntity?.id || rzpEntity?.order_id;
    const event = payload?.event as string | undefined;

    if (!paymentId && !rzpEntity?.order_id && !providerTxnId) {
      throw new BadRequestException('paymentId or providerTxnId is required in webhook payload');
    }

    let payment = paymentId
      ? await this.prisma.payment.findUnique({ where: { id: paymentId } })
      : null;

    if (!payment && (rzpEntity?.order_id || providerTxnId)) {
      payment = await this.prisma.payment.findFirst({
        where: {
          OR: [
            ...(rzpEntity?.order_id ? [{ providerTxnId: rzpEntity.order_id }] : []),
            ...(providerTxnId ? [{ providerTxnId }] : []),
          ],
        },
      });
    }

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    const isSuccessEvent =
      payload?.status === 'SUCCESS' ||
      event === 'payment.captured' ||
      event === 'payment.authorized' ||
      event === 'order.paid';

    if (payment.status === PaymentStatus.SUCCESS && isSuccessEvent) {
      return { received: true, message: 'Already processed' };
    }

    const newStatus = isSuccessEvent ? PaymentStatus.SUCCESS : PaymentStatus.FAILED;

    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: newStatus,
          providerTxnId: providerTxnId || payment.providerTxnId,
          paidAt: newStatus === PaymentStatus.SUCCESS ? new Date() : undefined,
        },
      });

      if (newStatus === PaymentStatus.SUCCESS) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: OrderStatus.PLACED },
        });

        await tx.deliveryEvent.create({
          data: {
            orderId: payment.orderId,
            eventType: DeliveryEventType.PAYMENT_RECEIVED,
            title: 'Payment Received',
            description: 'Payment confirmed via webhook verification.',
          },
        });
      }
    });

    return { received: true };
  }

  async refund(actorId: string, dto: ProcessRefundDto) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: dto.paymentId },
      include: { order: true, refunds: true },
    });

    if (!payment) {
      throw new NotFoundException('Payment record not found');
    }

    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BadRequestException('Only successful payments can be refunded');
    }

    const alreadyRefundedPaise = (payment.refunds || [])
      .filter((r) => r.status !== RefundStatus.FAILED)
      .reduce((sum, r) => sum + r.amountPaise, 0);

    if (alreadyRefundedPaise + dto.amountPaise > payment.amountPaise) {
      throw new BadRequestException('Refund amount exceeds remaining refundable payment amount');
    }

    let referenceNumber = `REF-${Date.now()}`;
    if (payment.method !== PaymentMethod.CASH && payment.providerTxnId) {
      const gatewayRefund = await this.razorpayProvider.refund({
        providerPaymentId: payment.providerTxnId,
        amountPaise: dto.amountPaise,
        reason: dto.reason,
      });
      referenceNumber = gatewayRefund.gatewayRefundId;
    }

    const isFullRefund = alreadyRefundedPaise + dto.amountPaise >= payment.amountPaise;

    const refund = await this.prisma.$transaction(async (tx) => {
      const ref = await tx.refund.create({
        data: {
          paymentId: payment.id,
          orderId: payment.orderId,
          amountPaise: dto.amountPaise,
          reason: dto.reason,
          status: RefundStatus.PROCESSED,
          referenceNumber,
          processedAt: new Date(),
        },
      });

      if (isFullRefund) {
        await tx.payment.update({
          where: { id: payment.id },
          data: { status: PaymentStatus.REFUNDED },
        });
      }

      await tx.notification.create({
        data: {
          userId: payment.order.customerId,
          title: 'Refund Processed',
          message: `Refund of ₹${dto.amountPaise / 100} has been processed for order ${payment.order.trackingNumber}.`,
          type: 'PAYMENT',
          metadata: { orderId: payment.orderId, refundId: ref.id },
        },
      });

      return ref;
    });

    await this.auditService.log({
      actorId,
      action: 'PAYMENT_REFUNDED',
      entity: 'Refund',
      entityId: refund.id,
      details: { amount: dto.amountPaise / 100, reason: dto.reason },
    });

    return refund;
  }
}
