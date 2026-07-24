import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RedisService } from '@common/services/redis.service';
import { Otp } from '@entities/otp.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { REDIS_KEYS } from '@common/constants';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly redis: RedisService,
    private readonly config: ConfigService,
    @InjectRepository(Otp) private readonly otpRepo: Repository<Otp>,
  ) {}

  private generateOtpCode(length: number): string {
    const digits = '0123456789';
    let code = '';
    for (let i = 0; i < length; i++) {
      code += digits[Math.floor(Math.random() * 10)];
    }
    return code;
  }

  async sendOtp(phone: string): Promise<{ otp: string; expiresIn: number }> {
    const length = this.config.get<number>('OTP_LENGTH', 6);
    const expiresIn = this.config.get<number>('OTP_EXPIRES_IN', 300);
    const code = this.generateOtpCode(length);

    try {
      await this.redis.set(`${REDIS_KEYS.OTP_PREFIX}${phone}`, code, expiresIn);
    } catch (err) {
      this.logger.warn(`Redis unavailable, persisting OTP only to DB: ${err.message}`);
    }

    // Always persist in DB for audit + fallback
    const expiresAt = new Date(Date.now() + expiresIn * 1000);
    const otp = this.otpRepo.create({ phone, code, expiresAt, isUsed: false });
    await this.otpRepo.save(otp);

    // Mock OTP service — log to console for development
    this.logger.warn(`[MOCK OTP SERVICE] Phone: ${phone} | Code: ${code}`);

    return { otp: code, expiresIn };
  }

  async verifyOtp(phone: string, code: string): Promise<boolean> {
    // Try Redis first
    try {
      const key = `${REDIS_KEYS.OTP_PREFIX}${phone}`;
      const stored = await this.redis.get(key);
      if (stored) {
        if (stored !== code) return false;
        await this.redis.del(key);
        await this.markAsUsedInDb(phone, code);
        return true;
      }
    } catch (err) {
      this.logger.warn(`Redis unavailable during verify, falling back to DB: ${err.message}`);
    }

    // Fallback: check DB
    const record = await this.otpRepo.findOne({
      where: { phone, code, isUsed: false, expiresAt: MoreThan(new Date()) },
      order: { createdAt: 'DESC' },
    });
    if (!record) return false;
    record.isUsed = true;
    await this.otpRepo.save(record);
    return true;
  }

  private async markAsUsedInDb(phone: string, code: string) {
    const record = await this.otpRepo.findOne({
      where: { phone, code, isUsed: false },
      order: { createdAt: 'DESC' },
    });
    if (record) {
      record.isUsed = true;
      await this.otpRepo.save(record);
    }
  }
}
