import { ApiProperty } from '@nestjs/swagger';
import {
  IsEnum,
  IsOptional,
  IsString,
} from 'class-validator';
import { PaymentMethod } from '@common/enums';

export class CreateOrderDto {
  @ApiProperty({ example: 'uuid-address-id' })
  @IsString()
  addressId: string;

  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.COD,
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiProperty({ required: false, example: 'WELCOME50' })
  @IsOptional()
  @IsString()
  couponCode?: string;

  @ApiProperty({ required: false, example: 'Please ring the bell twice' })
  @IsOptional()
  @IsString()
  specialInstructions?: string;
}

export class CancelOrderDto {
  @ApiProperty({ example: 'Changed my mind' })
  @IsString()
  reason: string;
}
