import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { TrackingService } from './tracking.service';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';
import {
  getAllowedOrigins,
  getSecuritySecret,
  isOriginAllowed,
} from '../common/config/security.config';

@WebSocketGateway({
  cors: {
    origin: (origin, callback) => {
      const isProd = process.env.NODE_ENV === 'production';
      const allowed = getAllowedOrigins();
      if (isOriginAllowed(origin, allowed, isProd)) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by WebSocket CORS policy`), false);
      }
    },
    credentials: true,
  },
  namespace: '/tracking',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  constructor(
    private jwtService: JwtService,
    private configService: ConfigService,
    private trackingService: TrackingService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(
    client: Socket,
    callback: (err: Error | null, success?: boolean) => void,
  ) {
    const token =
      client.handshake.auth?.token ||
      client.handshake.headers['authorization']?.replace('Bearer ', '');

    if (!token) {
      return callback(new Error('Authentication required'), false);
    }

    try {
      const payload = this.jwtService.verify(token, {
        secret: getSecuritySecret(
          this.configService,
          'JWT_SECRET',
          'super_secret_jwt_access_token_key_for_nextus_pdms_2026_dev',
        ),
      });
      client.data.user = payload;
      this.logger.log(`Client connected to tracking: ${client.id}`);
      return callback(null, true);
    } catch (e) {
      return callback(new Error('Invalid or expired token'), false);
    }
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join_order')
  async handleJoinOrder(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { orderId: string; trackingNumber?: string },
  ) {
    const orderId = data?.orderId;
    if (!orderId) return { error: 'orderId is required' };

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, customerId: true, partnerId: true, trackingNumber: true },
    });

    if (!order) {
      return { error: 'Order not found' };
    }

    const user = client.data?.user;
    let authorized = false;

    if (user?.role === Role.ADMIN || user?.role === Role.OPERATIONS) {
      authorized = true;
    } else if (user?.role === Role.CUSTOMER && order.customerId === user.sub) {
      authorized = true;
    } else if (user?.role === Role.PARTNER && order.partnerId) {
      const partner = await this.prisma.partnerProfile.findUnique({
        where: { userId: user.sub },
        select: { id: true },
      });
      if (partner && partner.id === order.partnerId) {
        authorized = true;
      }
    } else if (data?.trackingNumber && data.trackingNumber === order.trackingNumber) {
      authorized = true;
    }

    if (!authorized) {
      return { error: 'Unauthorized to join order tracking room' };
    }

    const room = `order:${orderId}`;
    client.join(room);
    this.logger.log(`Socket ${client.id} joined room ${room}`);
    return { success: true, room };
  }

  @SubscribeMessage('update_location')
  async handleUpdateLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      orderId: string;
      latitude: number;
      longitude: number;
      speed?: number;
      heading?: number;
    },
  ) {
    const userId = client.data?.user?.sub;
    if (!userId) {
      return { error: 'Authentication required for broadcasting GPS location' };
    }

    try {
      const point = await this.trackingService.recordLocation({
        orderId: data.orderId,
        partnerUserId: userId,
        latitude: data.latitude,
        longitude: data.longitude,
        speed: data.speed,
        heading: data.heading,
      });

      const room = `order:${data.orderId}`;
      this.server.to(room).emit('location_update', {
        orderId: data.orderId,
        latitude: point.latitude,
        longitude: point.longitude,
        speed: point.speed,
        heading: point.heading,
        recordedAt: point.recordedAt,
      });

      return { success: true, recordedAt: point.recordedAt };
    } catch (err: any) {
      return { error: err.message };
    }
  }
}
