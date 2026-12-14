import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { RedisService } from '../../redis/redis.service';

export const RATE_LIMIT_KEY = 'rate_limit_options';

export interface RateLimitOptions {
  windowSec: number;
  max: number;
}

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly memoryStore = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly redisService?: RedisService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(RATE_LIMIT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!options) {
      return true;
    }

    const req = context.switchToHttp().getRequest<Request>();
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const route = `${req.method}:${req.route?.path || req.path}`;
    const key = `rl:${route}:${ip}`;

    const redisCount = await this.redisService?.incrementRateLimit(key, options.windowSec);
    if (typeof redisCount === 'number') {
      if (redisCount > options.max) {
        throw new HttpException(
          'Too many requests, please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      return true;
    }

    // In-memory sliding window fallback when Redis is unavailable
    const now = Date.now();
    if (this.memoryStore.size > 5000) {
      for (const [entryKey, val] of this.memoryStore.entries()) {
        if (val.resetAt <= now) {
          this.memoryStore.delete(entryKey);
        }
      }
    }

    const existing = this.memoryStore.get(key);
    if (!existing || existing.resetAt <= now) {
      this.memoryStore.set(key, {
        count: 1,
        resetAt: now + options.windowSec * 1000,
      });
      return true;
    }

    existing.count += 1;
    if (existing.count > options.max) {
      throw new HttpException(
        'Too many requests, please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }
}
