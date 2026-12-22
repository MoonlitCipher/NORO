import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private _connected = false;

  async onModuleInit() {
    try {
      await this.$connect();
      this._connected = true;
      this.logger.log('Prisma Client connected to database');
    } catch (err) {
      this.logger.warn(`Database unavailable: ${err.message}. Running in degraded mode.`);
      this._connected = false;
    }
  }

  async onModuleDestroy() {
    if (this._connected) {
      await this.$disconnect();
      this._connected = false;
    }
  }
}
