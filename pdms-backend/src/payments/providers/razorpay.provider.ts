import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import {
  CreateOrderParams,
  GatewayOrderResult,
  IPaymentProvider,
  ProcessRefundParams,
  RefundResult,
  VerifySignatureParams,
} from './payment-provider.interface';

@Injectable()
export class RazorpayProvider implements IPaymentProvider {
  private readonly logger = new Logger(RazorpayProvider.name);
  private keyId: string;
  private keySecret: string;
  private isConfigured: boolean;

  constructor(private configService: ConfigService) {
    const configuredKeyId = this.configService.get<string>('RAZORPAY_KEY_ID');
    const configuredSecret = this.configService.get<string>('RAZORPAY_KEY_SECRET');
    this.isConfigured = Boolean(
      configuredKeyId &&
        configuredSecret &&
        !configuredKeyId.includes('placeholder') &&
        !configuredSecret.includes('placeholder'),
    );
    this.keyId = configuredKeyId || 'rzp_test_noro_demo_key';
    this.keySecret = configuredSecret || 'noro_razorpay_secret_dev_2026';
  }

  async createOrder(params: CreateOrderParams): Promise<GatewayOrderResult> {
    const isProd = this.configService.get<string>('NODE_ENV') === 'production';

    if (this.isConfigured) {
      try {
        const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');
        const res = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${auth}`,
          },
          body: JSON.stringify({
            amount: params.amountPaise,
            currency: params.currency,
            receipt: params.receipt,
            notes: params.notes,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as any;
          return {
            gatewayOrderId: data.id,
            amountPaise: data.amount,
            currency: data.currency,
            keyId: this.keyId,
          };
        }
        const errText = await res.text().catch(() => '');
        if (isProd) {
          throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
        }
        this.logger.warn(`Razorpay API order creation failed (${res.status}), using sandbox order`);
      } catch (err: any) {
        if (isProd) {
          throw err;
        }
        this.logger.warn(`Razorpay connection error: ${err.message}, falling back to sandbox`);
      }
    } else if (isProd) {
      throw new Error('Razorpay credentials are not configured for production payments');
    }

    // Sandbox / Test fallback mode
    const mockOrderId = `order_rzp_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    return {
      gatewayOrderId: mockOrderId,
      amountPaise: params.amountPaise,
      currency: params.currency,
      keyId: this.keyId,
    };
  }

  verifySignature(params: VerifySignatureParams): boolean {
    if (!params.signature || !params.gatewayOrderId || !params.providerPaymentId) {
      return false;
    }

    // In local dev / test mock mode, accept mock signatures starting with 'sig-' or 'sig_'
    if (
      (params.signature.startsWith('sig-') || params.signature.startsWith('sig_')) &&
      this.configService.get<string>('NODE_ENV') !== 'production'
    ) {
      return true;
    }

    try {
      const body = `${params.gatewayOrderId}|${params.providerPaymentId}`;
      const expected = crypto
        .createHmac('sha256', this.keySecret)
        .update(body)
        .digest('hex');

      const expectedBuf = Buffer.from(expected);
      const signatureBuf = Buffer.from(params.signature);

      if (expectedBuf.length !== signatureBuf.length) {
        return false;
      }
      return crypto.timingSafeEqual(expectedBuf, signatureBuf);
    } catch (e) {
      this.logger.error('Signature verification error', e);
      return false;
    }
  }

  async refund(params: ProcessRefundParams): Promise<RefundResult> {
    if (this.isConfigured) {
      try {
        const auth = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');
        const res = await fetch(
          `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.providerPaymentId)}/refund`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Basic ${auth}`,
            },
            body: JSON.stringify({
              amount: params.amountPaise,
              notes: params.reason ? { reason: params.reason } : undefined,
            }),
          },
        );

        if (res.ok) {
          const data = (await res.json()) as any;
          return {
            gatewayRefundId: data.id,
            amountPaise: data.amount ?? params.amountPaise,
            status: data.status ?? 'processed',
          };
        }

        const errText = await res.text().catch(() => '');
        if (this.configService.get<string>('NODE_ENV') === 'production') {
          throw new Error(`Razorpay refund failed (${res.status}): ${errText}`);
        }
        this.logger.warn(`Razorpay API refund failed (${res.status}), using sandbox refund`);
      } catch (err: any) {
        if (this.configService.get<string>('NODE_ENV') === 'production') {
          throw err;
        }
        this.logger.warn(`Razorpay refund error: ${err.message}, falling back to sandbox`);
      }
    } else if (this.configService.get<string>('NODE_ENV') === 'production') {
      throw new Error('Razorpay credentials are not configured for production refunds');
    }

    const refundId = `rfnd_rzp_${Date.now()}`;
    return {
      gatewayRefundId: refundId,
      amountPaise: params.amountPaise,
      status: 'processed',
    };
  }
}
