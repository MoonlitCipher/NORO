import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTicketDto, ReplyTicketDto } from './dto/support.dto';
import {
  NotificationType,
  Role,
  TicketPriority,
  TicketStatus,
  UserStatus,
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

    const ticket = await this.prisma.supportTicket.create({
      data: {
        userId,
        orderId: resolvedOrderId,
        subject: dto.subject,
        message: dto.message,
        priority: dto.priority || TicketPriority.MEDIUM,
      },
      include: TICKET_INCLUDE,
    });

    // Notify all active Admin & Operations staff immediately when a new ticket arrives
    try {
      const admins = await this.prisma.user.findMany({
        where: {
          role: { in: [Role.ADMIN, Role.OPERATIONS] },
          status: UserStatus.ACTIVE,
        },
        select: { id: true },
      });

      if (admins.length > 0) {
        const senderName = ticket.user?.name || 'User';
        const senderRole = ticket.user?.role || 'CUSTOMER';
        const orderSuffix = ticket.order?.trackingNumber ? ` (${ticket.order.trackingNumber})` : '';

        await this.prisma.notification.createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            title: `New Ticket: ${ticket.subject}`,
            message: `${senderName} (${senderRole}) raised a ticket${orderSuffix}: ${ticket.message}`,
            type: NotificationType.SYSTEM,
            metadata: {
              kind: 'TICKET_ARRIVED',
              ticketId: ticket.id,
              subject: ticket.subject,
              status: ticket.status,
              priority: ticket.priority,
              trackingNumber: ticket.order?.trackingNumber || null,
              senderName,
              senderRole,
            },
          })),
        });
      }
    } catch {
      // Admin notification creation should not block ticket submission.
    }

    return ticket;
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
      const statusVerb =
        nextStatus === TicketStatus.RESOLVED || nextStatus === TicketStatus.CLOSED
          ? 'Solved'
          : 'Updated';

      await this.prisma.notification.create({
        data: {
          userId: ticket.userId,
          title: `Ticket ${statusVerb}: ${ticket.subject}`,
          message: dto.response,
          type: NotificationType.SYSTEM,
          metadata: {
            kind: 'TICKET_RESOLVED',
            ticketId: updated.id,
            subject: ticket.subject,
            response: dto.response,
            status: nextStatus,
            respondedAt: updated.respondedAt,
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
