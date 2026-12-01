import { NotFoundException } from '@nestjs/common';
import { Role, TicketPriority, TicketStatus, UserStatus } from '@prisma/client';
import { SupportService } from './support.service';

describe('SupportService', () => {
  let service: SupportService;
  let prisma: {
    order: { findFirst: jest.Mock };
    user: { findMany: jest.Mock };
    supportTicket: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    notification: { create: jest.Mock; createMany: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      order: { findFirst: jest.fn() },
      user: { findMany: jest.fn().mockResolvedValue([{ id: 'admin-1' }, { id: 'ops-1' }]) },
      supportTicket: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      notification: {
        create: jest.fn().mockResolvedValue({}),
        createMany: jest.fn().mockResolvedValue({ count: 2 }),
      },
    };
    service = new SupportService(prisma as any);
  });

  it('resolves tracking number and notifies admins when creating a ticket', async () => {
    prisma.order.findFirst.mockResolvedValue({ id: 'order-uuid-1' });
    prisma.supportTicket.create.mockResolvedValue({
      id: 'ticket-1',
      orderId: 'order-uuid-1',
      subject: 'Delay or ETA update',
      message: 'ETA check',
      priority: TicketPriority.HIGH,
      status: TicketStatus.OPEN,
      user: { name: 'Devi Kumar', role: Role.CUSTOMER },
      order: { trackingNumber: 'PDMS-10246' },
    });

    const created = await service.createTicket('user-1', {
      orderId: 'PDMS-10246',
      subject: 'Delay or ETA update',
      message: 'ETA check',
      priority: TicketPriority.HIGH,
    });

    expect(prisma.supportTicket.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          orderId: 'order-uuid-1',
          priority: TicketPriority.HIGH,
        }),
      }),
    );
    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { role: { in: [Role.ADMIN, Role.OPERATIONS] }, status: UserStatus.ACTIVE },
      }),
    );
    expect(prisma.notification.createMany).toHaveBeenCalledTimes(1);
    expect(created.id).toBe('ticket-1');
  });

  it('filters tickets by userId for customers and returns all for admin/operations', async () => {
    prisma.supportTicket.findMany.mockResolvedValue([]);

    await service.getTickets({ id: 'cust-1', role: Role.CUSTOMER });
    expect(prisma.supportTicket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'cust-1' } }),
    );

    await service.getTickets(
      { id: 'ops-1', role: Role.OPERATIONS },
      { status: TicketStatus.OPEN },
    );
    expect(prisma.supportTicket.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: TicketStatus.OPEN } }),
    );
  });

  it('throws NotFoundException when replying to missing ticket and notifies requester with solution', async () => {
    prisma.supportTicket.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.replyTicket('missing', { response: 'Done' }),
    ).rejects.toThrow(NotFoundException);

    prisma.supportTicket.findUnique.mockResolvedValueOnce({
      id: 'ticket-1',
      userId: 'cust-1',
      subject: 'Delay or ETA update',
      order: { trackingNumber: 'PDMS-10246' },
    });
    prisma.supportTicket.update.mockResolvedValueOnce({
      id: 'ticket-1',
      status: TicketStatus.RESOLVED,
      response: 'Partner is 5 mins away',
      respondedAt: new Date(),
    });

    const res = await service.replyTicket('ticket-1', {
      response: 'Partner is 5 mins away',
      status: TicketStatus.RESOLVED,
    });

    expect(res.status).toBe(TicketStatus.RESOLVED);
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'cust-1',
          title: 'Ticket Solved: Delay or ETA update',
          message: 'Partner is 5 mins away',
        }),
      }),
    );

    // Verify partner-raised ticket on a customer's order ONLY notifies the partner who raised it
    prisma.notification.create.mockClear();
    prisma.supportTicket.findUnique.mockResolvedValueOnce({
      id: 'ticket-p1',
      userId: 'partner-9',
      subject: 'Gate access blocked',
      order: { trackingNumber: 'PDMS-10246', customerId: 'cust-1' },
    });
    prisma.supportTicket.update.mockResolvedValueOnce({
      id: 'ticket-p1',
      status: TicketStatus.RESOLVED,
      response: 'Customer confirmed gate code 4412',
      respondedAt: new Date(),
    });

    await service.replyTicket('ticket-p1', {
      response: 'Customer confirmed gate code 4412',
      status: TicketStatus.RESOLVED,
    });

    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'partner-9' }),
      }),
    );
  });
});
