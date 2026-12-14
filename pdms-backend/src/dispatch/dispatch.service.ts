import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AssignmentStatus,
  DeliveryEventType,
  KycStatus,
  OrderStatus,
} from '@prisma/client';
import { Queue, Worker } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { AssignOrderDto } from './dto/assign-order.dto';
import { AuditService } from '../audit/audit.service';
import { RedisService } from '../redis/redis.service';

const DISPATCH_EXPIRY_QUEUE = 'dispatch-expiry';

@Injectable()
export class DispatchService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DispatchService.name);
  private expiryQueue: Queue | null = null;
  private expiryWorker: Worker | null = null;

  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
    @Optional() private configService?: ConfigService,
    @Optional() private redisService?: RedisService,
  ) {}

  async onModuleInit() {
    if (
      this.configService?.get<string>('NODE_ENV') === 'test' ||
      !this.redisService?.isConnected()
    ) {
      return;
    }

    const host = this.configService?.get<string>('REDIS_HOST', 'localhost');
    const port = Number(this.configService?.get<string>('REDIS_PORT', '6379'));
    const password = this.configService?.get<string>('REDIS_PASSWORD');
    const connection = {
      host,
      port,
      password: password || undefined,
    };

    try {
      this.expiryQueue = new Queue(DISPATCH_EXPIRY_QUEUE, { connection });
      this.expiryWorker = new Worker(
        DISPATCH_EXPIRY_QUEUE,
        async (job) => {
          if (job.name === 'expire-offers') {
            await this.expireStaleOffers(job.data?.orderId);
          }
        },
        { connection },
      );

      this.expiryWorker.on('failed', (job, err) => {
        this.logger.warn(`Dispatch expiry job ${job?.id} failed: ${err.message}`);
      });

      this.logger.log('BullMQ dispatch-expiry worker initialized');
    } catch (err: any) {
      this.logger.warn(`Failed to initialize BullMQ dispatch worker: ${err.message}`);
    }
  }

  async onModuleDestroy() {
    await this.expiryWorker?.close().catch(() => undefined);
    await this.expiryQueue?.close().catch(() => undefined);
  }

  private calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  async offerOrderToNearbyPartners(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        trackingNumber: true,
        status: true,
        partnerId: true,
        pickupAddress: true,
        pickupLat: true,
        pickupLng: true,
      },
    });

    if (!order || order.status !== OrderStatus.PLACED || order.partnerId) {
      return [];
    }

    const candidatePartners = await this.prisma.partnerProfile.findMany({
      where: {
        kycStatus: KycStatus.APPROVED,
        isAvailable: true,
      },
      take: 25,
      select: { id: true, userId: true, currentLat: true, currentLng: true },
    });

    if (candidatePartners.length === 0) {
      return [];
    }

    const availablePartners = [...candidatePartners]
      .sort((a, b) => {
        const distA =
          typeof a.currentLat === 'number' && typeof a.currentLng === 'number'
            ? this.calculateDistanceKm(order.pickupLat ?? 8.1883, order.pickupLng ?? 77.4119, a.currentLat, a.currentLng)
            : Number.MAX_SAFE_INTEGER;
        const distB =
          typeof b.currentLat === 'number' && typeof b.currentLng === 'number'
            ? this.calculateDistanceKm(order.pickupLat ?? 8.1883, order.pickupLng ?? 77.4119, b.currentLat, b.currentLng)
            : Number.MAX_SAFE_INTEGER;
        return distA - distB;
      })
      .slice(0, 5);

    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
    const createdOffers = await this.prisma.$transaction(async (tx) => {
      const offers = [];
      for (const partner of availablePartners) {
        const offer = await tx.deliveryAssignment.create({
          data: {
            orderId: order.id,
            partnerId: partner.id,
            status: AssignmentStatus.OFFERED,
            expiresAt,
          },
        });
        offers.push(offer);

        await tx.notification.create({
          data: {
            userId: partner.userId,
            title: 'New Delivery Request',
            message: `New parcel ${order.trackingNumber} available for pickup at ${order.pickupAddress}.`,
            type: 'ORDER_STATUS',
            metadata: { orderId: order.id, trackingNumber: order.trackingNumber },
          },
        });
      }
      return offers;
    });

    if (this.expiryQueue) {
      await this.expiryQueue
        .add(
          'expire-offers',
          { orderId: order.id },
          { delay: 120_000, removeOnComplete: true, removeOnFail: 20 },
        )
        .catch((err) =>
          this.logger.warn(`Could not enqueue offer expiry job: ${err.message}`),
        );
    }

    return createdOffers;
  }

  async getPartnerOffers(userId: string) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { userId },
      select: { id: true },
    });

    if (!partner) {
      throw new ForbiddenException('Delivery partner not found');
    }

    return this.prisma.deliveryAssignment.findMany({
      where: {
        partnerId: partner.id,
        status: AssignmentStatus.OFFERED,
        expiresAt: { gt: new Date() },
        order: {
          status: OrderStatus.PLACED,
          partnerId: null,
        },
      },
      orderBy: { expiresAt: 'asc' },
      include: {
        order: {
          include: {
            customer: { select: { name: true, phone: true } },
          },
        },
      },
    });
  }

  async expireStaleOffers(orderId?: string) {
    const result = await this.prisma.deliveryAssignment.updateMany({
      where: {
        ...(orderId ? { orderId } : {}),
        status: AssignmentStatus.OFFERED,
        expiresAt: { lt: new Date() },
      },
      data: { status: AssignmentStatus.EXPIRED },
    });
    return result.count;
  }

  async acceptJob(orderId: string, userId: string) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { userId },
      include: { user: true },
    });

    if (!partner) {
      throw new ForbiddenException('You are not registered as a delivery partner');
    }

    if (partner.kycStatus !== KycStatus.APPROVED) {
      throw new ForbiddenException('Your partner KYC is pending verification or suspended');
    }

    // Atomic claim with concurrency protection
    const result = await this.prisma.$transaction(async (tx) => {
      // 1. Try atomic update
      const updateResult = await tx.order.updateMany({
        where: {
          id: orderId,
          status: OrderStatus.PLACED,
          partnerId: null,
        },
        data: {
          partnerId: partner.id,
          status: OrderStatus.ASSIGNED,
        },
      });

      if (updateResult.count === 0) {
        throw new ConflictException(
          'This delivery job has already been claimed by another partner or is no longer available.',
        );
      }

      // 2. Fetch updated order
      const order = await tx.order.findUnique({
        where: { id: orderId },
      });

      // 3. Cancel any outstanding offered assignments for this order
      await tx.deliveryAssignment.updateMany({
        where: {
          orderId,
          status: AssignmentStatus.OFFERED,
        },
        data: {
          status: AssignmentStatus.CANCELLED,
        },
      });

      // 4. Record acceptance in DeliveryAssignment
      await tx.deliveryAssignment.create({
        data: {
          orderId,
          partnerId: partner.id,
          status: AssignmentStatus.ACCEPTED,
          respondedAt: new Date(),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      // 5. Record event
      await tx.deliveryEvent.create({
        data: {
          orderId,
          partnerId: partner.id,
          eventType: DeliveryEventType.PARTNER_ASSIGNED,
          title: 'Partner Assigned',
          description: `${partner.user.name} accepted the delivery job`,
        },
      });

      // 6. Notify customer
      await tx.notification.create({
        data: {
          userId: order.customerId,
          title: 'Delivery Partner Assigned',
          message: `${partner.user.name} is on the way to pick up your parcel.`,
          type: 'ORDER_STATUS',
          metadata: { orderId, partnerName: partner.user.name },
        },
      });

      return order;
    });

    await this.auditService.log({
      actorId: userId,
      action: 'JOB_ACCEPTED',
      entity: 'Order',
      entityId: orderId,
      details: { partnerId: partner.id },
    });

    return result;
  }

  async rejectJob(orderId: string, userId: string) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { userId },
    });

    if (!partner) {
      throw new ForbiddenException('Delivery partner not found');
    }

    await this.prisma.deliveryAssignment.updateMany({
      where: {
        orderId,
        partnerId: partner.id,
        status: AssignmentStatus.OFFERED,
      },
      data: {
        status: AssignmentStatus.REJECTED,
        respondedAt: new Date(),
      },
    });

    await this.prisma.deliveryAssignment.create({
      data: {
        orderId,
        partnerId: partner.id,
        status: AssignmentStatus.REJECTED,
        respondedAt: new Date(),
        expiresAt: new Date(),
      },
    });

    return { message: 'Job offer declined' };
  }

  async manualAssign(dto: AssignOrderDto, actorId: string) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { id: dto.partnerId },
      include: { user: true },
    });

    if (!partner) {
      throw new NotFoundException('Delivery partner not found');
    }

    if (partner.kycStatus !== KycStatus.APPROVED) {
      throw new BadRequestException('Cannot assign order to unapproved or suspended partner');
    }

    const order = await this.prisma.order.findUnique({
      where: { id: dto.orderId },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== OrderStatus.PLACED && order.status !== OrderStatus.ASSIGNED) {
      throw new BadRequestException(
        `Cannot assign partner to order with status ${order.status}`,
      );
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const ord = await tx.order.update({
        where: { id: dto.orderId },
        data: {
          partnerId: partner.id,
          status: OrderStatus.ASSIGNED,
        },
      });

      await tx.deliveryAssignment.updateMany({
        where: {
          orderId: dto.orderId,
          status: AssignmentStatus.OFFERED,
        },
        data: {
          status: AssignmentStatus.CANCELLED,
        },
      });

      await tx.deliveryAssignment.create({
        data: {
          orderId: dto.orderId,
          partnerId: partner.id,
          status: AssignmentStatus.ACCEPTED,
          respondedAt: new Date(),
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        },
      });

      await tx.deliveryEvent.create({
        data: {
          orderId: dto.orderId,
          partnerId: partner.id,
          eventType: DeliveryEventType.PARTNER_ASSIGNED,
          title: 'Partner Assigned Manually',
          description: `${partner.user.name} assigned by operations team`,
        },
      });

      await tx.notification.create({
        data: {
          userId: order.customerId,
          title: 'Delivery Partner Assigned',
          message: `${partner.user.name} has been assigned to your order.`,
          type: 'ORDER_STATUS',
          metadata: { orderId: dto.orderId },
        },
      });

      return ord;
    });

    await this.auditService.log({
      actorId,
      action: 'MANUAL_DISPATCH_ASSIGNMENT',
      entity: 'Order',
      entityId: dto.orderId,
      details: { partnerId: dto.partnerId },
    });

    return updated;
  }
}
