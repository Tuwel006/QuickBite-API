import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Coupon, DiscountType } from '@entities/coupon.entity';
import { ApplyCouponDto } from './dto/coupon.dto';
import { BusinessLogicException, ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class CouponsService {
  constructor(@InjectRepository(Coupon) private readonly coupons: Repository<Coupon>) {}

  async findAll() {
    return this.coupons.find({ where: { isActive: true } });
  }

  async apply(dto: ApplyCouponDto) {
    const coupon = await this.coupons.findOne({
      where: { code: dto.code.toUpperCase(), isActive: true },
    });
    if (!coupon) throw new ResourceNotFoundException('Coupon');

    const now = new Date();
    if (coupon.validFrom && coupon.validFrom > now) {
      throw new BusinessLogicException('Coupon is not yet valid');
    }
    if (coupon.validUntil && coupon.validUntil < now) {
      throw new BusinessLogicException('Coupon has expired');
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      throw new BusinessLogicException('Coupon usage limit reached');
    }
    if (dto.subtotal < Number(coupon.minOrderAmount)) {
      throw new BusinessLogicException(
        `Minimum order amount is ${coupon.minOrderAmount}`,
      );
    }

    let discountAmount: number;
    if (coupon.discountType === DiscountType.PERCENTAGE) {
      discountAmount = (dto.subtotal * Number(coupon.discountValue)) / 100;
      if (
        coupon.maxDiscountAmount &&
        discountAmount > Number(coupon.maxDiscountAmount)
      ) {
        discountAmount = Number(coupon.maxDiscountAmount);
      }
    } else {
      discountAmount = Number(coupon.discountValue);
    }

    discountAmount = Math.min(discountAmount, dto.subtotal);

    return {
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: Number(discountAmount.toFixed(2)),
    };
  }
}
