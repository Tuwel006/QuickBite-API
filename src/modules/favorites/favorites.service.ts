import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Favorite } from '@entities/favorite.entity';
import { Food } from '@entities/food.entity';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private readonly favorites: Repository<Favorite>,
    @InjectRepository(Food) private readonly foods: Repository<Food>,
  ) {}

  async list(userId: string) {
    const favs = await this.favorites.find({
      where: { userId },
      relations: ['food', 'food.restaurant', 'food.category'],
      order: { createdAt: 'DESC' },
    });
    return favs.map((f) => f.food);
  }

  async add(userId: string, foodId: string) {
    const food = await this.foods.findOne({ where: { id: foodId } });
    if (!food) throw new ResourceNotFoundException('Food');

    const existing = await this.favorites.findOne({ where: { userId, foodId } });
    if (existing) {
      return existing;
    }
    const fav = this.favorites.create({ userId, foodId });
    return this.favorites.save(fav);
  }

  async remove(userId: string, id: string) {
    const fav = await this.favorites.findOne({ where: { id, userId } });
    if (!fav) throw new ResourceNotFoundException('Favorite');
    await this.favorites.remove(fav);
    return { message: 'Removed from favorites' };
  }
}
