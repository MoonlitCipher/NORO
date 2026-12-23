import { Injectable, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private _connected = false;

  async onModuleInit() {
    // Do NOT connect here - Prisma connects lazily on first query.
    // This allows the backend to start even if the database is temporarily
    // unavailable (e.g., during cold starts on Render).
    this.logger.log('Prisma Client initialized (deferred connection)');
  }

  async onModuleDestroy() {
    if (this._connected) {
      await this.$disconnect();
      this._connected = false;
    }
  }

  async ensureConnected() {
    if (!this._connected) {
      try {
        await this.$connect();
        this._connected = true;
        this.logger.log('Prisma Client connected to database');
      } catch (err) {
        this.logger.warn(`Database unavailable: ${err.message}. Requests requiring DB will fail.`);
        throw err;
      }
    }
  }
}
