import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;
  private hasLoggedDown = false;

  constructor(private config: ConfigService) {}

  async onModuleInit() {
    // Suppress ioredis's default error console spam; we surface a single warning instead.
    this.client = new Redis({
      host: this.config.get<string>('REDIS_HOST', 'localhost'),
      port: this.config.get<number>('REDIS_PORT', 6379),
      password: this.config.get<string>('REDIS_PASSWORD') || undefined,
      db: this.config.get<number>('REDIS_DB', 0),
      retryStrategy: (times) => Math.min(times * 100, 3000),
      lazyConnect: false,
      maxRetriesPerRequest: 1,
    });

    // Silence ioredis's default error stream
    this.client.on('error', () => {
      if (!this.hasLoggedDown) {
        this.logger.warn(
          'Redis is unreachable. Falling back to DB-only OTP — install Redis or set REDIS_HOST to a running instance.',
        );
        this.hasLoggedDown = true;
      }
    });
    this.client.on('connect', () => {
      this.hasLoggedDown = false;
      this.logger.log('Redis connected');
    });
  }

  async onModuleDestroy() {
    try {
      await this.client?.quit();
    } catch {
      /* ignore */
    }
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (ttl) {
      await this.client.set(key, value, 'EX', ttl);
    } else {
      await this.client.set(key, value);
    }
  }

  async get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  async del(key: string): Promise<void> {
    await this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    const r = await this.client.exists(key);
    return r === 1;
  }

  async increment(key: string): Promise<number> {
    return this.client.incr(key);
  }
}
