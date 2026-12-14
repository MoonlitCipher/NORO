import { DispatchService } from './dispatch.service';
import { AssignmentStatus, KycStatus, OrderStatus } from '@prisma/client';
import { ConflictException, ForbiddenException } from '@nestjs/common';

describe('DispatchService', () => {
  let service: DispatchService;
  let mockPrisma: any;
  let mockAudit: any;

  beforeEach(() => {
    mockPrisma = {
      partnerProfile: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'partner-1',
          userId: 'user-partner',
          kycStatus: KycStatus.APPROVED,
          user: { name: 'Raj' },
        }),
        findMany: jest.fn().mockResolvedValue([
          { id: 'partner-1', userId: 'user-partner-1' },
          { id: 'partner-2', userId: 'user-partner-2' },
        ]),
      },
      order: {
        findUnique: jest.fn(),
        updateMany: jest.fn(),
      },
      deliveryAssignment: {
        create: jest.fn().mockResolvedValue({ id: 'assign-1' }),
        findMany: jest.fn().mockResolvedValue([]),
        updateMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
      notification: {
        create: jest.fn(),
      },
      $transaction: jest.fn((cb) => cb(mockPrisma)),
    };
    mockAudit = { log: jest.fn() };
    service = new DispatchService(mockPrisma, mockAudit);
  });

  it('throws ConflictException when job was already claimed by another partner (concurrency test)', async () => {
    // updateMany returns count: 0 when another partner claimed it first
    mockPrisma.order.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.acceptJob('ord-123', 'user-partner'),
    ).rejects.toThrow(ConflictException);
  });

  it('offers placed orders to online KYC-approved partners and expires stale offers', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-123',
      trackingNumber: 'PDMS-999',
      status: OrderStatus.PLACED,
      partnerId: null,
      pickupAddress: 'Parvathipuram, Nagercoil',
    });

    const offers = await service.offerOrderToNearbyPartners('ord-123');
    expect(offers).toHaveLength(2);
    expect(mockPrisma.deliveryAssignment.create).toHaveBeenCalledTimes(2);
    expect(mockPrisma.notification.create).toHaveBeenCalledTimes(2);

    const expired = await service.expireStaleOffers('ord-123');
    expect(expired).toBe(2);
    expect(mockPrisma.deliveryAssignment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { status: AssignmentStatus.EXPIRED },
      }),
    );
  });

  it('sorts candidate partners by proximity to pickup coordinates and caps offers at 5', async () => {
    mockPrisma.order.findUnique.mockResolvedValue({
      id: 'ord-geo',
      trackingNumber: 'PDMS-GEO',
      status: OrderStatus.PLACED,
      partnerId: null,
      pickupAddress: 'Vadasery, Nagercoil',
      pickupLat: 8.1883,
      pickupLng: 77.4119,
    });

    mockPrisma.partnerProfile.findMany.mockResolvedValue([
      { id: 'far-unknown', userId: 'u-far-null', currentLat: null, currentLng: null },
      { id: 'far-kanyakumari', userId: 'u-far', currentLat: 8.0883, currentLng: 77.5385 },
      { id: 'near-1', userId: 'u-n1', currentLat: 8.189, currentLng: 77.412 },
      { id: 'mid-2', userId: 'u-m2', currentLat: 8.21, currentLng: 77.42 },
      { id: 'near-2', userId: 'u-n2', currentLat: 8.19, currentLng: 77.413 },
      { id: 'mid-1', userId: 'u-m1', currentLat: 8.2, currentLng: 77.415 },
      { id: 'mid-3', userId: 'u-m3', currentLat: 8.22, currentLng: 77.43 },
    ]);

    const offers = await service.offerOrderToNearbyPartners('ord-geo');

    expect(offers).toHaveLength(5);
    const offeredPartnerIds = mockPrisma.deliveryAssignment.create.mock.calls.map(
      (call: any[]) => call[0].data.partnerId,
    );
    expect(offeredPartnerIds).toEqual(['near-1', 'near-2', 'mid-1', 'mid-2', 'mid-3']);
  });

  it('returns active direct offers for an authenticated partner or rejects unknown partner', async () => {
    const activeOffer = { id: 'assign-1', orderId: 'ord-1', status: AssignmentStatus.OFFERED };
    mockPrisma.deliveryAssignment.findMany.mockResolvedValue([activeOffer]);

    const offers = await service.getPartnerOffers('user-partner');
    expect(offers).toEqual([activeOffer]);
    expect(mockPrisma.deliveryAssignment.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          partnerId: 'partner-1',
          status: AssignmentStatus.OFFERED,
        }),
      }),
    );

    mockPrisma.partnerProfile.findUnique.mockResolvedValueOnce(null);
    await expect(service.getPartnerOffers('missing-user')).rejects.toThrow(ForbiddenException);
  });
});
