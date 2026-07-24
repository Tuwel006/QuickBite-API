import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Review } from '@entities/review.entity';
import { Food } from '@entities/food.entity';
import { CreateReviewDto } from './dto/review.dto';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    @InjectRepository(Food) private readonly foods: Repository<Food>,
  ) {}

  async findByFood(foodId: string) {
    return this.reviews.find({
      where: { foodId },
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async create(userId: string, dto: CreateReviewDto) {
    const food = await this.foods.findOne({ where: { id: dto.foodId } });
    if (!food) throw new ResourceNotFoundException('Food');

    const review = this.reviews.create({
      userId,
      foodId: dto.foodId,
      restaurantId: food.restaurantId,
      rating: dto.rating,
      comment: dto.comment,
    });
    const saved = await this.reviews.save(review);

    // Recalculate food rating
    const allReviews = await this.reviews.find({ where: { foodId: dto.foodId } });
    const avg = allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length;
    food.rating = Number(avg.toFixed(2));
    food.ratingCount = allReviews.length;
    await this.foods.save(food);

    return saved;
  }
}
