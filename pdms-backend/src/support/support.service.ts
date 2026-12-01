import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto, ReplyTicketDto } from './dto/support.dto';
import {
  NotificationType,
  Role,
  TicketPriority,
  TicketStatus,
} from '@prisma/client';

const TICKET_INCLUDE = {
  user: {
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      role: true,
    },
  },
  order: {
    select: {
      id: true,
      trackingNumber: true,
      status: true,
    },
  },
};

@Injectable()
export class SupportService {
  constructor(private prisma: PrismaService) {}

  async createTicket(userId: string, dto: CreateTicketDto) {
    let resolvedOrderId: string | undefined;
    const rawOrderRef = dto.orderId?.trim();
    if (rawOrderRef) {
      const matchedOrder = await this.prisma.order.findFirst({
        where: {
          OR: [{ id: rawOrderRef }, { trackingNumber: rawOrderRef }],
        },
        select: { id: true },
      });
      if (matchedOrder) {
        resolvedOrderId = matchedOrder.id;
      }
    }

    return this.prisma.supportTicket.create({
      data: {
        userId,
        orderId: resolvedOrderId,
        subject: dto.subject,
        message: dto.message,
        priority: dto.priority || TicketPriority.MEDIUM,
      },
      include: TICKET_INCLUDE,
    });
  }

  async getTickets(
    user: { id: string; role: Role },
    filters?: { status?: TicketStatus; priority?: TicketPriority },
  ) {
    const where: any = {};
    if (user.role === Role.CUSTOMER || user.role === Role.PARTNER) {
      where.userId = user.id;
    }
    if (filters?.status) {
      where.status = filters.status;
    }
    if (filters?.priority) {
      where.priority = filters.priority;
    }

    return this.prisma.supportTicket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: TICKET_INCLUDE,
    });
  }

  async replyTicket(ticketId: string, dto: ReplyTicketDto) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: { order: { select: { trackingNumber: true } } },
    });

    if (!ticket) {
      throw new NotFoundException('Ticket not found');
    }

    const nextStatus = dto.status || TicketStatus.RESOLVED;
    const updated = await this.prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        response: dto.response,
        respondedAt: new Date(),
        status: nextStatus,
      },
      include: TICKET_INCLUDE,
    });

    try {
      await this.prisma.notification.create({
        data: {
          userId: ticket.userId,
          title: `Support Ticket ${nextStatus.replace(/_/g, ' ')}`,
          message: dto.response,
          type: NotificationType.SYSTEM,
          metadata: {
            ticketId: updated.id,
            status: nextStatus,
            trackingNumber: ticket.order?.trackingNumber || null,
          },
        },
      });
    } catch {
      // Notification creation should not fail support resolution.
    }

    return updated;
  }
}
