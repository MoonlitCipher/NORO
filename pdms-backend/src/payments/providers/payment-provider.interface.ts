export interface CreateOrderParams {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

export interface GatewayOrderResult {
  gatewayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId?: string;
}

export interface VerifySignatureParams {
  gatewayOrderId: string;
  providerPaymentId: string;
  signature: string;
}

export interface ProcessRefundParams {
  providerPaymentId: string;
  amountPaise: number;
  reason?: string;
}

export interface RefundResult {
  gatewayRefundId: string;
  amountPaise: number;
  status: string;
}

export interface IPaymentProvider {
  createOrder(params: CreateOrderParams): Promise<GatewayOrderResult>;
  verifySignature(params: VerifySignatureParams): boolean;
  refund(params: ProcessRefundParams): Promise<RefundResult>;
}
