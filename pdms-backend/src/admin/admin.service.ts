import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DocumentStatus,
  KycStatus,
  OrderStatus,
  PaymentStatus,
  RefundStatus,
  Role,
  UserStatus,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateKycDto, UpdateUserStatusDto, VerifyDocDto } from './dto/admin.dto';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private auditService: AuditService,
  ) {}

  async getDashboardMetrics() {
    const [
      totalOrders,
      activeOrders,
      deliveredOrders,
      cancelledOrders,
      totalCustomers,
      totalPartners,
      onlinePartners,
      pendingKycPartners,
      earningsAggregate,
      recentOrders,
    ] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({
        where: {
          status: {
            in: [
              OrderStatus.PLACED,
              OrderStatus.ASSIGNED,
              OrderStatus.PICKUP_IN_PROGRESS,
              OrderStatus.PICKED_UP,
              OrderStatus.IN_TRANSIT,
              OrderStatus.OUT_FOR_DELIVERY,
            ],
          },
        },
      }),
      this.prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      this.prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      this.prisma.user.count({ where: { role: Role.CUSTOMER } }),
      this.prisma.partnerProfile.count(),
      this.prisma.partnerProfile.count({ where: { isAvailable: true } }),
      this.prisma.partnerProfile.count({ where: { kycStatus: KycStatus.PENDING } }),
      this.prisma.partnerEarning.aggregate({
        _sum: {
          grossAmountPaise: true,
          commissionPaise: true,
          netAmountPaise: true,
        },
      }),
      this.prisma.order.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { select: { name: true, phone: true } },
          partner: {
            include: {
              user: { select: { name: true, phone: true } },
            },
          },
        },
      }),
    ]);

    const grossRevenuePaise = earningsAggregate._sum.grossAmountPaise || 0;
    const platformCommissionPaise = earningsAggregate._sum.commissionPaise || 0;

    return {
      metrics: {
        totalOrders,
        activeOrders,
        deliveredOrders,
        cancelledOrders,
        totalCustomers,
        totalPartners,
        onlinePartners,
        pendingKycPartners,
        grossRevenuePaise,
        grossRevenueRupees: grossRevenuePaise / 100,
        platformCommissionPaise,
        platformCommissionRupees: platformCommissionPaise / 100,
      },
      recentOrders,
    };
  }

  async getPartners() {
    return this.prisma.partnerProfile.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true, status: true } },
        vehicles: true,
        documents: true,
      },
    });
  }

  async getPartnerDetails(partnerId: string) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { id: partnerId },
      include: {
        user: true,
        vehicles: true,
        documents: true,
        orders: { take: 10, orderBy: { createdAt: 'desc' } },
        earnings: { take: 10, orderBy: { createdAt: 'desc' } },
      },
    });

    if (!partner) {
      throw new NotFoundException('Partner not found');
    }

    return partner;
  }

  async updatePartnerKyc(partnerId: string, actorId: string, dto: UpdateKycDto) {
    const partner = await this.prisma.partnerProfile.findUnique({
      where: { id: partnerId },
      include: { user: true },
    });

    if (!partner) {
      throw new NotFoundException('Partner not found');
    }

    const updated = await this.prisma.partnerProfile.update({
      where: { id: partnerId },
      data: {
        kycStatus: dto.status,
      },
      include: { user: true },
    });

    // Notify partner user
    await this.prisma.notification.create({
      data: {
        userId: partner.userId,
        title: `KYC Verification: ${dto.status}`,
        message:
          dto.status === KycStatus.APPROVED
            ? 'Your KYC documents have been approved! You can now go online and receive delivery jobs.'
            : `Your KYC status is now ${dto.status}. Reason: ${dto.reason || 'Please check submitted documents.'}`,
        type: 'SYSTEM',
      },
    });

    await this.auditService.log({
      actorId,
      action: `PARTNER_KYC_${dto.status}`,
      entity: 'PartnerProfile',
      entityId: partnerId,
      details: { status: dto.status, reason: dto.reason },
    });

    return updated;
  }

  async verifyDocument(docId: string, actorId: string, dto: VerifyDocDto) {
    const doc = await this.prisma.partnerDocument.findUnique({
      where: { id: docId },
    });

    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    const updated = await this.prisma.partnerDocument.update({
      where: { id: docId },
      data: {
        verificationStatus: dto.status,
        rejectionReason: dto.rejectionReason,
        verifiedAt: dto.status === DocumentStatus.VERIFIED ? new Date() : undefined,
      },
    });

    await this.auditService.log({
      actorId,
      action: `PARTNER_DOC_${dto.status}`,
      entity: 'PartnerDocument',
      entityId: docId,
      details: { status: dto.status, reason: dto.rejectionReason },
    });

    return updated;
  }

  async getLiveTrackingList() {
    return this.prisma.order.findMany({
      where: {
        status: {
          in: [
            OrderStatus.ASSIGNED,
            OrderStatus.PICKUP_IN_PROGRESS,
            OrderStatus.PICKED_UP,
            OrderStatus.IN_TRANSIT,
            OrderStatus.OUT_FOR_DELIVERY,
          ],
        },
      },
      include: {
        customer: { select: { name: true, phone: true } },
        partner: {
          include: {
            user: { select: { name: true, phone: true } },
            vehicles: true,
          },
        },
        trackingPoints: {
          orderBy: { recordedAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getCustomers(search?: string) {
    const where: any = { role: Role.CUSTOMER };
    if (search?.trim()) {
      where.OR = [
        { name: { contains: search.trim(), mode: 'insensitive' } },
        { phone: { contains: search.trim(), mode: 'insensitive' } },
        { email: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    return this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        status: true,
        createdAt: true,
        _count: {
          select: { ordersAsCustomer: true },
        },
      },
    });
  }

  async updateUserStatus(userId: string, actorId: string, dto: UpdateUserStatusDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const nextUser = await tx.user.update({
        where: { id: userId },
        data: { status: dto.status },
        select: { id: true, name: true, phone: true, email: true, role: true, status: true },
      });

      if (dto.status === UserStatus.SUSPENDED) {
        await tx.refreshToken.updateMany({
          where: { userId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }

      return nextUser;
    });

    await this.auditService.log({
      actorId,
      action: `USER_STATUS_${dto.status}`,
      entity: 'User',
      entityId: userId,
      details: { status: dto.status },
    });

    return updated;
  }

  async getPayments() {
    return this.prisma.payment.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        order: {
          select: {
            id: true,
            trackingNumber: true,
            status: true,
            customer: { select: { name: true, phone: true } },
          },
        },
        refunds: true,
      },
    });
  }

  async getReports() {
    const [ordersByStatus, paymentsByMethod, refundsAgg, earningsAgg, ticketCounts] =
      await Promise.all([
        this.prisma.order.groupBy({
          by: ['status'],
          _count: { _all: true },
          _sum: { fareTotalPaise: true },
        }),
        this.prisma.payment.groupBy({
          by: ['method', 'status'],
          _count: { _all: true },
          _sum: { amountPaise: true },
        }),
        this.prisma.refund.aggregate({
          where: { status: RefundStatus.PROCESSED },
          _sum: { amountPaise: true },
          _count: { _all: true },
        }),
        this.prisma.partnerEarning.aggregate({
          _sum: {
            grossAmountPaise: true,
            commissionPaise: true,
            netAmountPaise: true,
          },
        }),
        this.prisma.supportTicket.groupBy({
          by: ['status'],
          _count: { _all: true },
        }),
      ]);

    const successfulPaymentsPaise = paymentsByMethod
      .filter((p) => p.status === PaymentStatus.SUCCESS)
      .reduce((sum, p) => sum + (p._sum.amountPaise || 0), 0);

    return {
      ordersByStatus: ordersByStatus.map((row) => ({
        status: row.status,
        count: row._count._all,
        totalPaise: row._sum.fareTotalPaise || 0,
      })),
      paymentsByMethod: paymentsByMethod.map((row) => ({
        method: row.method,
        status: row.status,
        count: row._count._all,
        totalPaise: row._sum.amountPaise || 0,
      })),
      totals: {
        successfulPaymentsPaise,
        refundedPaise: refundsAgg._sum.amountPaise || 0,
        refundCount: refundsAgg._count._all,
        grossDeliveredPaise: earningsAgg._sum.grossAmountPaise || 0,
        platformCommissionPaise: earningsAgg._sum.commissionPaise || 0,
        partnerNetPaise: earningsAgg._sum.netAmountPaise || 0,
      },
      supportTicketsByStatus: ticketCounts.map((row) => ({
        status: row.status,
        count: row._count._all,
      })),
    };
  }
}
