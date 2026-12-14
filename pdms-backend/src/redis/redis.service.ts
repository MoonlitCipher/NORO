import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis | null = null;
  private available = false;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    if (this.configService.get<string>('NODE_ENV') === 'test') {
      return;
    }

    const host = this.configService.get<string>('REDIS_HOST');
    if (!host) {
      return;
    }

    const port = Number(this.configService.get<string>('REDIS_PORT', '6379'));
    const password = this.configService.get<string>('REDIS_PASSWORD');

    this.client = new Redis({
      host,
      port,
      password: password || undefined,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      retryStrategy: (times) => (times > 2 ? null : 500),
    });

    this.client.on('error', (err) => {
      if (this.available) {
        this.logger.warn(`Redis error: ${err.message}`);
      }
      this.available = false;
    });

    this.client.on('ready', () => {
      this.available = true;
      this.logger.log(`Connected to Redis at ${host}:${port}`);
    });

    try {
      await this.client.connect();
      await this.client.ping();
      this.available = true;
    } catch (err: any) {
      this.available = false;
      this.logger.warn(`Redis unavailable (${err.message}); falling back to in-memory mode`);
      await this.client.quit().catch(() => undefined);
      this.client = null;
    }
  }

  async onModuleDestroy() {
    if (this.client) {
      await this.client.quit().catch(() => undefined);
      this.client = null;
      this.available = false;
    }
  }

  isConnected(): boolean {
    return this.available && this.client !== null;
  }

  getClient(): Redis | null {
    return this.isConnected() ? this.client : null;
  }

  async incrementRateLimit(key: string, windowSec: number): Promise<number | null> {
    if (!this.isConnected() || !this.client) {
      return null;
    }
    try {
      const count = await this.client.incr(key);
      if (count === 1) {
        await this.client.expire(key, windowSec);
      }
      return count;
    } catch {
      return null;
    }
  }

  async ping(): Promise<'up' | 'down' | 'disabled'> {
    if (!this.client) return 'disabled';
    try {
      const pong = await this.client.ping();
      return pong === 'PONG' ? 'up' : 'down';
    } catch {
      return 'down';
    }
  }
}
