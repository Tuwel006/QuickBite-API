import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class AddFavoriteDto {
  @ApiProperty({ description: 'Food UUID' })
  @IsString()
  foodId: string;
}
