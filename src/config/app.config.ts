import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private config: ConfigService) {}

  get nodeEnv(): string {
    return this.config.get<string>('NODE_ENV', 'development');
  }

  get port(): number {
    return this.config.get<number>('PORT', 3000);
  }

  get apiPrefix(): string {
    return this.config.get<string>('API_PREFIX', 'api/v1');
  }

  get corsOrigin(): string | string[] {
    return this.config.get<string>('CORS_ORIGIN', '*');
  }

  /**
   * Master app secret (32-byte random hex) for HMAC signing of webhooks,
   * callback payloads, or any internal signature verification.
   */
  get appSecret(): string {
    return this.config.get<string>(
      'APP_SECRET',
      'quickbite-default-app-secret-change-me',
    );
  }

  get jwtAccessSecret(): string {
    return this.config.get<string>('JWT_ACCESS_SECRET', 'quickbite-secret');
  }

  get jwtAccessExpiresIn(): string {
    return this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
  }

  get jwtRefreshSecret(): string {
    return this.config.get<string>('JWT_REFRESH_SECRET', 'quickbite-refresh-secret');
  }

  get jwtRefreshExpiresIn(): string {
    return this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');
  }

  get otpExpiresIn(): number {
    return this.config.get<number>('OTP_EXPIRES_IN', 300);
  }

  get otpLength(): number {
    return this.config.get<number>('OTP_LENGTH', 6);
  }

  get bcryptRounds(): number {
    return this.config.get<number>('BCRYPT_ROUNDS', 10);
  }

  isProduction(): boolean {
    return this.nodeEnv === 'production';
  }
}
