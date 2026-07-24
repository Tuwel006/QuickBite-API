import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '@entities/user.entity';
import { RefreshToken } from '@entities/refresh-token.entity';
import { OtpService } from './services/otp.service';
import {
  BusinessLogicException,
  UnauthorizedException,
} from '@common/exceptions/custom.exceptions';
import { ChangePasswordDto, LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly otpService: OtpService,
  ) {}

  // ────────────────────────────────────────────────────────────
  // OTP-based flow (existing)
  // ────────────────────────────────────────────────────────────

  async sendOtp(phone: string) {
    const result = await this.otpService.sendOtp(phone);
    return {
      expiresIn: result.expiresIn,
      devOtp: process.env.NODE_ENV === 'production' ? undefined : result.otp,
    };
  }

  async verifyOtp(phone: string, otp: string) {
    const valid = await this.otpService.verifyOtp(phone, otp);
    if (!valid) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    let user = await this.users.findOne({ where: { phone } });
    if (!user) {
      user = this.users.create({
        phone,
        name: `User ${phone.slice(-4)}`,
        isVerified: true,
        signupMethod: 'PHONE_OTP',
      });
      user = await this.users.save(user);
    } else if (!user.isVerified) {
      user.isVerified = true;
      user = await this.users.save(user);
    }

    const tokens = await this.generateTokens(user.id, user.phone, user.name);
    return this.buildAuthResponse(user, tokens);
  }

  // ────────────────────────────────────────────────────────────
  // Password-based flow (new)
  // ────────────────────────────────────────────────────────────

  async register(dto: RegisterDto) {
    const existing = await this.users.findOne({ where: { phone: dto.phone } });
    if (existing) {
      throw new BusinessLogicException(
        'An account with this phone already exists. Please login instead.',
      );
    }

    const rounds = parseInt(this.config.get<string>('BCRYPT_ROUNDS', '10'), 10);
    const hash = await bcrypt.hash(dto.password, rounds);

    const user = this.users.create({
      phone: dto.phone,
      name: dto.name,
      email: dto.email,
      avatar: dto.avatar,
      password: hash,
      isVerified: true,
      signupMethod: 'PASSWORD',
    });
    const saved = await this.users.save(user);

    const tokens = await this.generateTokens(saved.id, saved.phone, saved.name);
    return this.buildAuthResponse(saved, tokens);
  }

  async login(dto: LoginDto) {
    // We need to load the password even though the column has `select: false`
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.phone = :phone', { phone: dto.phone })
      .getOne();

    if (!user || !user.password) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    const ok = await bcrypt.compare(dto.password, user.password);
    if (!ok) {
      throw new UnauthorizedException('Invalid phone or password');
    }

    const tokens = await this.generateTokens(user.id, user.phone, user.name);
    return this.buildAuthResponse(user, tokens);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.password')
      .where('u.id = :id', { id: userId })
      .getOne();

    if (!user || !user.password) {
      throw new BusinessLogicException(
        'No password set on this account. Use OTP login instead.',
      );
    }

    const ok = await bcrypt.compare(dto.currentPassword, user.password);
    if (!ok) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    const rounds = parseInt(this.config.get<string>('BCRYPT_ROUNDS', '10'), 10);
    user.password = await bcrypt.hash(dto.newPassword, rounds);
    await this.users.save(user);

    // Invalidate existing refresh tokens — security best practice after password change
    await this.refreshTokens.update({ userId, isRevoked: false }, { isRevoked: true });

    return { message: 'Password changed successfully. Please log in again.' };
  }

  // ────────────────────────────────────────────────────────────
  // Shared token helpers
  // ────────────────────────────────────────────────────────────

  private async generateTokens(id: string, phone: string, name: string) {
    const payload = { sub: id, phone, name };

    const accessExpires = this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');
    const refreshExpires = this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_ACCESS_SECRET'),
      expiresIn: accessExpires,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('JWT_REFRESH_SECRET'),
      expiresIn: refreshExpires,
    });

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);
    await this.refreshTokens.save(
      this.refreshTokens.create({ token: refreshToken, userId: id, expiresAt }),
    );

    return {
      accessToken,
      refreshToken,
      accessExpiresIn: accessExpires,
      refreshExpiresIn: refreshExpires,
      tokenType: 'Bearer',
    };
  }

  private buildAuthResponse(user: User, tokens: any) {
    return {
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        avatar: user.avatar,
        isVerified: user.isVerified,
        signupMethod: user.signupMethod,
      },
      ...tokens,
    };
  }

  async refresh(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new UnauthorizedException('User not found');
    await this.refreshTokens.update({ userId, isRevoked: false }, { isRevoked: true });
    const tokens = await this.generateTokens(user.id, user.phone, user.name);
    return this.buildAuthResponse(user, tokens);
  }

  async logout(userId: string, refreshToken?: string) {
    if (refreshToken) {
      await this.refreshTokens.update({ token: refreshToken }, { isRevoked: true });
    } else {
      await this.refreshTokens.update({ userId, isRevoked: false }, { isRevoked: true });
    }
    return { message: 'Logged out successfully' };
  }
}
