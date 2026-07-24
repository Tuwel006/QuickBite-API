import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';

@Injectable()
export class TypeOrmConfigService implements TypeOrmOptionsFactory {
  constructor(private configService: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    const useSsl = this.configService.get<string>('DB_SSL', 'false') === 'true';
    const isServerless =
      this.configService.get<string>('VERCEL', 'false') === 'true' ||
      this.configService.get<string>('SERVERLESS', 'false') === 'true';

    return {
      type: 'postgres',
      host: this.configService.get<string>('DB_HOST', 'localhost'),
      port: this.configService.get<number>('DB_PORT', 5432),
      username: this.configService.get<string>('DB_USERNAME', 'postgres'),
      password: this.configService.get<string>('DB_PASSWORD', 'postgres'),
      database: this.configService.get<string>('DB_NAME', 'quickbite'),
      entities: [__dirname + '/../database/entities/*.entity{.ts,.js}'],
      // Disable synchronize in production / serverless — schema sync is too heavy
      synchronize:
        this.configService.get<string>('DB_SYNCHRONIZE', 'false') === 'true',
      logging:
        this.configService.get<string>('DB_LOGGING', 'false') === 'false'
          ? false
          : ['query', 'error'],
      autoLoadEntities: true,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      // Serverless-friendly connection pool: limit connections per instance
      // and let them close quickly after the request finishes.
      extra: {
        ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
        max: isServerless ? 1 : 10,
        idleTimeoutMillis: isServerless ? 5000 : 30000,
        connectionTimeoutMillis: 10000,
      },
    };
  }
}
