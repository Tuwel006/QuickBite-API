import {
  Controller,
  Post,
  Body,
  HttpCode,
  UseGuards,
  Get,
  Patch,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { AuthService } from './auth.service';
import {
  SendOtpDto,
  VerifyOtpDto,
  RefreshTokenDto,
  LogoutDto,
  RegisterDto,
  LoginDto,
  ChangePasswordDto,
} from './dto/auth.dto';
import { Public } from '@common/decorators/public.decorator';
import { GetUserId } from '@common/decorators/get-user.decorator';
import { JwtRefreshGuard } from '@common/guards/jwt-refresh.guard';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // ─────────────────────────────────────────────
  // OTP login (existing)
  // ─────────────────────────────────────────────

  @Public()
  @Post('send-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'Send OTP to phone number' })
  async sendOtp(@Body() dto: SendOtpDto) {
    return this.authService.sendOtp(dto.phone);
  }

  @Public()
  @Post('verify-otp')
  @HttpCode(200)
  @ApiOperation({ summary: 'Verify OTP and login/register the user' })
  @ApiBody({ type: VerifyOtpDto })
  async verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto.phone, dto.otp);
  }

  @Public()
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(200)
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiBearerAuth('refresh-token')
  async refresh(@Body() _dto: RefreshTokenDto, @GetUserId() userId: string) {
    return this.authService.refresh(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  @HttpCode(200)
  @ApiOperation({ summary: 'Logout / revoke refresh tokens' })
  @ApiBearerAuth()
  async logout(@GetUserId() userId: string, @Body() dto: LogoutDto) {
    return this.authService.logout(userId, dto.refreshToken);
  }

  // ─────────────────────────────────────────────
  // Password register/login (new)
  // ─────────────────────────────────────────────

  @Public()
  @Post('register')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Register a new account with phone + password',
    description:
      'Creates a new user, hashes the password with bcrypt, and returns access + refresh tokens.',
  })
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Login with phone + password',
    description:
      'Returns access + refresh tokens. Use this for accounts created via /auth/register.',
  })
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('change-password')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Change the current user\'s password',
    description:
      'Requires the current password. All refresh tokens are revoked after a successful change.',
  })
  @ApiBearerAuth()
  async changePassword(
    @GetUserId() userId: string,
    @Body() dto: ChangePasswordDto,
  ) {
    return this.authService.changePassword(userId, dto);
  }

  // ─────────────────────────────────────────────

  @Public()
  @Get('health')
  @ApiOperation({ summary: 'Health check' })
  health() {
    return { status: 'ok', service: 'quickbite-auth' };
  }
}
