import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { FoodsService } from './foods.service';
import { Public } from '@common/decorators/public.decorator';
import { PaginationDto } from '@common/dto/base.dto';
import { ReviewsService } from '../reviews/reviews.service';

@ApiTags('Foods')
@Controller('foods')
export class FoodsController {
  constructor(
    private readonly foodsService: FoodsService,
    private readonly reviewsService: ReviewsService,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List all foods (with filters)' })
  list(@Query() dto: PaginationDto) {
    return this.foodsService.findAll(dto);
  }

  @Public()
  @Get('bestsellers')
  @ApiOperation({ summary: 'Get bestseller foods' })
  bestsellers() {
    return this.foodsService.findBestsellers(20);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get single food by id' })
  detail(@Param('id') id: string) {
    return this.foodsService.findOne(id);
  }

  @Public()
  @Get(':id/reviews')
  @ApiOperation({ summary: 'Get reviews for a food item' })
  reviews(@Param('id') id: string) {
    return this.reviewsService.findByFood(id);
  }
}
