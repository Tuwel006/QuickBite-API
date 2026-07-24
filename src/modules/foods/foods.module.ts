import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Food } from '@entities/food.entity';
import { Review } from '@entities/review.entity';
import { FoodsService } from './foods.service';
import { FoodsController } from './foods.controller';
import { ReviewsModule } from '../reviews/reviews.module';

@Module({
  imports: [TypeOrmModule.forFeature([Food, Review]), ReviewsModule],
  controllers: [FoodsController],
  providers: [FoodsService],
  exports: [FoodsService],
})
export class FoodsModule {}
