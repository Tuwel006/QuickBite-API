import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsString } from 'class-validator';

export class ApplyCouponDto {
  @ApiProperty({ example: 'WELCOME50' })
  @IsString()
  code: string;

  @ApiProperty({ example: 450, description: 'Cart subtotal for validation' })
  @IsNumber()
  subtotal: number;
}
