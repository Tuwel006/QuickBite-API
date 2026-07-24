import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Restaurant } from '@entities/restaurant.entity';
import { Food } from '@entities/food.entity';
import { RestaurantsService } from './restaurants.service';
import { RestaurantsController } from './restaurants.controller';
import { FoodsModule } from '../foods/foods.module';

@Module({
  imports: [TypeOrmModule.forFeature([Restaurant, Food]), FoodsModule],
  controllers: [RestaurantsController],
  providers: [RestaurantsService],
  exports: [RestaurantsService],
})
export class RestaurantsModule {}
