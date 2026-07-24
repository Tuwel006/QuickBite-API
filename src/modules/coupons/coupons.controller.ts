import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CouponsService } from './coupons.service';
import { ApplyCouponDto } from './dto/coupon.dto';
import { Public } from '@common/decorators/public.decorator';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';

@ApiTags('Coupons')
@Controller('coupons')
export class CouponsController {
  constructor(private readonly couponsService: CouponsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all available coupons' })
  list() {
    return this.couponsService.findAll();
  }

  @Public()
  @Post('apply')
  @ApiOperation({ summary: 'Apply a coupon and calculate discount' })
  apply(@Body() dto: ApplyCouponDto) {
    return this.couponsService.apply(dto);
  }
}
