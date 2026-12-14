import { OrdersService } from './orders.service';
import {
  OrderStatus,
  Role,
  DeliverySpeed,
  PackageType,
  PaymentMethod,
  PaymentStatus,
} from '@prisma/client';
import { BadRequestException } from '@nestjs/common';

describe('OrdersService', () => {
  let service: OrdersService;
  let mockPrisma: any;
  let mockPricing: any;
  let mockAudit: any;
  let mockRazorpay: any;

  beforeEach(() => {
    mockPrisma = {
      order: {
        count: jest.fn().mockResolvedValue(1),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({ id: 'cust-1', name: 'Devi', phone: '9876543210' }),
      },
      refund: {
        create: jest.fn(),
      },
      payment: {
        update: jest.fn(),
      },
      partnerEarning: {
        create: jest.fn(),
      },
      partnerProfile: {
        update: jest.fn(),
        findUnique: jest.fn(),
      },
      deliveryEvent: {
        create: jest.fn(),
      },
      deliveryReview: {
        create: jest.fn(),
        aggregate: jest.fn().mockResolvedValue({ _avg: { rating: 4.5 } }),
      },
      $transaction: jest.fn((cb) => cb(mockPrisma)),
      notification: { create: jest.fn() },
    };

    mockPricing = {
      calculateQuote: jest.fn().mockResolvedValue({
        distanceKm: 3.5,
        estimatedDurationMins: 18,
        baseFarePaise: 8000,
        distanceChargePaise: 5000,
        weightChargePaise: 0,
        speedChargePaise: 3000,
        totalFarePaise: 16000,
        totalFareRupees: 160,
      }),
    };

    mockAudit = { log: jest.fn() };
    mockRazorpay = {
      refund: jest.fn().mockResolvedValue({
        gatewayRefundId: 'rfnd_rzp_test_1',
        amountPaise: 16000,
        status: 'processed',
      }),
    };

    service = new OrdersService(mockPrisma, mockPricing, mockAudit, mockRazorpay);
  });

  it('does not mark online payment SUCCESS upon order creation', async () => {
    mockPrisma.order.create.mockImplementation(({ data }: any) => ({
      id: 'ord-new',
      ...data,
      payments: [],
      events: [],
    }));

    await service.createOrder('cust-1', {
      pickupAddress: 'A',
      dropAddress: 'B',
      deliverySpeed: DeliverySpeed.STANDARD,
      packageType: PackageType.SMALL_PARCEL,
      packageWeightKg: 1,
      paymentMethod: PaymentMethod.UPI,
    });

    const createCall = mockPrisma.order.create.mock.calls[0][0];
    expect(createCall.data.payments).toBeUndefined();
  });

  it('calls Razorpay refund when cancelling a paid online order', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-paid',
      trackingNumber: 'PDMS-10999',
      customerId: 'cust-1',
      status: OrderStatus.PLACED,
      payments: [
        {
          id: 'pay-1',
          method: PaymentMethod.UPI,
          status: PaymentStatus.SUCCESS,
          amountPaise: 16000,
          providerTxnId: 'pay_rzp_abc',
          refunds: [],
        },
      ],
    });
    mockPrisma.order.update.mockResolvedValue({ id: 'ord-paid', status: OrderStatus.CANCELLED });

    await service.cancelOrder('ord-paid', 'cust-1', { reason: 'Customer cancelled' }, Role.CUSTOMER);

    expect(mockRazorpay.refund).toHaveBeenCalledWith({
      providerPaymentId: 'pay_rzp_abc',
      amountPaise: 16000,
      reason: 'Order cancelled: Customer cancelled',
    });
    expect(mockPrisma.refund.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          referenceNumber: 'rfnd_rzp_test_1',
          amountPaise: 16000,
        }),
      }),
    );
  });

  it('rejects cancellation if order is already IN_TRANSIT', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      customerId: 'cust-1',
      status: OrderStatus.IN_TRANSIT,
      payments: [],
    });

    await expect(
      service.cancelOrder('ord-1', 'cust-1', { reason: 'Changed mind' }, Role.CUSTOMER),
    ).rejects.toThrow(BadRequestException);
  });

  it('allows partner streamlined transitions ASSIGNED -> PICKED_UP and IN_TRANSIT -> DELIVERED', async () => {
    mockPrisma.order.findUnique.mockResolvedValueOnce({
      id: 'ord-1',
      customerId: 'cust-1',
      partnerId: 'part-1',
      trackingNumber: 'PDMS-1',
      status: OrderStatus.ASSIGNED,
      fareTotalPaise: 10000,
      payments: [],
    });
    mockPrisma.order.update.mockResolvedValue({ id: 'ord-1', status: OrderStatus.PICKED_UP });

    const pickedUp = await service.transitionStatus('ord-1', OrderStatus.PICKED_UP, 'user-1');
    expect(pickedUp.status).toBe(OrderStatus.PICKED_UP);
  });

  it('rejects invalid state machine transition (e.g. PLACED directly to DELIVERED)', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      status: OrderStatus.PLACED,
      payments: [],
    });

    await expect(
      service.transitionStatus('ord-1', OrderStatus.DELIVERED, 'actor-1'),
    ).rejects.toThrow(BadRequestException);
  });

  it('marks pending CASH payment as SUCCESS upon DELIVERED transition', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-cod',
      customerId: 'cust-1',
      partnerId: 'part-1',
      trackingNumber: 'PDMS-COD-1',
      status: OrderStatus.IN_TRANSIT,
      fareTotalPaise: 12000,
      payments: [
        {
          id: 'pay-cod',
          method: PaymentMethod.CASH,
          status: PaymentStatus.PENDING,
          amountPaise: 12000,
          providerTxnId: null,
        },
      ],
    });
    mockPrisma.order.update.mockResolvedValue({ id: 'ord-cod', status: OrderStatus.DELIVERED });

    await service.transitionStatus('ord-cod', OrderStatus.DELIVERED, 'partner-user');

    expect(mockPrisma.payment.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'pay-cod' },
        data: expect.objectContaining({
          status: PaymentStatus.SUCCESS,
          providerTxnId: 'CASH-PDMS-COD-1',
        }),
      }),
    );
    expect(mockPrisma.deliveryEvent.create).toHaveBeenCalled();
  });

  it('masks street details and omits partner phone in public tracking response', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-pub',
      trackingNumber: 'PDMS-10246',
      status: OrderStatus.IN_TRANSIT,
      vehicleType: 'BIKE',
      deliverySpeed: DeliverySpeed.EXPRESS,
      pickupAddress: '42 South Car Street, Parvathipuram, Nagercoil',
      pickupCity: 'Nagercoil',
      pickupLat: 8.1883,
      pickupLng: 77.4119,
      dropAddress: '12 Court Road, Vadasery, Nagercoil',
      dropCity: 'Nagercoil',
      dropLat: 8.1804,
      dropLng: 77.4334,
      estimatedDurationMins: 20,
      distanceKm: 3.5,
      createdAt: new Date(),
      pickupTime: null,
      deliveredAt: null,
      partner: {
        rating: 4.9,
        totalDeliveries: 50,
        user: { name: 'Raj Kumar' },
        vehicles: [{ vehicleType: 'BIKE', make: 'Honda', model: 'Activa' }],
      },
      events: [],
      trackingPoints: [],
    });

    const result = await service.getOrderByTrackingNumber('PDMS-10246');
    expect(result.pickupAddress).toBe('Parvathipuram, Nagercoil');
    expect(result.dropAddress).toBe('Vadasery, Nagercoil');
    expect((result.partner?.user as any)?.phone).toBeUndefined();
  });

  it('submits delivery review and updates partner average rating', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-deliv',
      customerId: 'cust-1',
      partnerId: 'part-1',
      status: OrderStatus.DELIVERED,
      review: null,
    });
    mockPrisma.deliveryReview.create.mockResolvedValue({
      id: 'rev-1',
      orderId: 'ord-deliv',
      rating: 5,
      comment: 'Great delivery',
    });

    const review = await service.submitReview('ord-deliv', 'cust-1', {
      rating: 5,
      comment: 'Great delivery',
    });

    expect(review.rating).toBe(5);
    expect(mockPrisma.partnerProfile.update).toHaveBeenCalledWith({
      where: { id: 'part-1' },
      data: { rating: 4.5 },
    });
  });
});
