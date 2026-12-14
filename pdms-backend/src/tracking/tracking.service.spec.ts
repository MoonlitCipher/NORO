import { Test, TestingModule } from '@nestjs/testing';
import { TrackingService } from './tracking.service';
import { PrismaService } from '../prisma/prisma.service';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';

describe('TrackingService', () => {
  let service: TrackingService;
  let prisma: any;

  beforeEach(async () => {
    prisma = {
      partnerProfile: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      order: {
        findUnique: jest.fn(),
      },
      trackingPoint: {
        create: jest.fn(),
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TrackingService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TrackingService>(TrackingService);
  });

  it('records location for an assigned delivery partner', async () => {
    prisma.partnerProfile.findUnique.mockResolvedValue({ id: 'part-1', userId: 'user-1' });
    prisma.order.findUnique.mockResolvedValue({ id: 'ord-1', partnerId: 'part-1' });
    prisma.trackingPoint.create.mockImplementation(({ data }: any) => ({
      id: 'tp-1',
      ...data,
      recordedAt: new Date(),
    }));

    const result = await service.recordLocation({
      orderId: 'ord-1',
      partnerUserId: 'user-1',
      latitude: 8.1883,
      longitude: 77.4119,
      speed: 25.5,
      heading: 180,
    });

    expect(result.id).toBe('tp-1');
    expect(result.latitude).toBe(8.1883);
    expect(prisma.partnerProfile.update).toHaveBeenCalledWith({
      where: { id: 'part-1' },
      data: { currentLat: 8.1883, currentLng: 77.4119 },
    });
  });

  it('throws ForbiddenException if partner is not assigned to order', async () => {
    prisma.partnerProfile.findUnique.mockResolvedValue({ id: 'part-1', userId: 'user-1' });
    prisma.order.findUnique.mockResolvedValue({ id: 'ord-1', partnerId: 'other-partner' });

    await expect(
      service.recordLocation({
        orderId: 'ord-1',
        partnerUserId: 'user-1',
        latitude: 8.1883,
        longitude: 77.4119,
      }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('denies tracking history access to unassigned partner', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'ord-1',
      customerId: 'cust-1',
      partnerId: 'other-partner',
      events: [],
      trackingPoints: [],
    });
    prisma.partnerProfile.findUnique.mockResolvedValue({ id: 'part-1' });

    await expect(
      service.getTrackingHistory('ord-1', { id: 'user-1', role: Role.PARTNER }),
    ).rejects.toThrow(ForbiddenException);
  });
});
