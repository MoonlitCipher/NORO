import { NotFoundException } from '@nestjs/common';
import { Role, TicketPriority, TicketStatus } from '@prisma/client';
import { SupportService } from './support.service';

describe('SupportService', () => {
  let service: SupportService;
  let prisma: {
    order: { findFirst: jest.Mock };
    supportTicket: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
    };
    notification: { create: jest.Mock };
  };

  beforeEach(() => {
    prisma = {
      order: { findFirst: jest.fn() },
      supportTicket: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      notification: { create: jest.fn().mockResolvedValue({}) },
    };
    service = new SupportService(prisma as any);
  });

  it('resolves tracking number when creating a ticket', async () => {
    prisma.order.findFirst.mockResolvedValue({ id: 'order-uuid-1' });
    prisma.supportTicket.create.mockResolvedValue({
      id: 'ticket-1',
      orderId: 'order-uuid-1',
      subject: 'Delay or ETA update',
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

  it('throws NotFoundException when replying to missing ticket and notifies on reply', async () => {
    prisma.supportTicket.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.replyTicket('missing', { response: 'Done' }),
    ).rejects.toThrow(NotFoundException);

    prisma.supportTicket.findUnique.mockResolvedValueOnce({
      id: 'ticket-1',
      userId: 'cust-1',
      order: { trackingNumber: 'PDMS-10246' },
    });
    prisma.supportTicket.update.mockResolvedValueOnce({
      id: 'ticket-1',
      status: TicketStatus.RESOLVED,
      response: 'Partner is 5 mins away',
    });

    const res = await service.replyTicket('ticket-1', {
      response: 'Partner is 5 mins away',
      status: TicketStatus.RESOLVED,
    });

    expect(res.status).toBe(TicketStatus.RESOLVED);
    expect(prisma.notification.create).toHaveBeenCalledTimes(1);
  });
});

