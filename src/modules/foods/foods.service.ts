import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Food } from '@entities/food.entity';
import { paginate } from '@common/utils/pagination';
import { PaginationDto } from '@common/dto/base.dto';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class FoodsService {
  constructor(@InjectRepository(Food) private readonly foods: Repository<Food>) {}

  async findByRestaurant(restaurantId: string) {
    return this.foods.find({
      where: { restaurantId, isAvailable: true },
      relations: ['category'],
      order: { isBestseller: 'DESC', rating: 'DESC' },
    });
  }

  async findOne(id: string) {
    const food = await this.foods.findOne({
      where: { id },
      relations: ['restaurant', 'category'],
    });
    if (!food) throw new ResourceNotFoundException('Food');
    return food;
  }

  async findAll(dto: PaginationDto & { category?: string; search?: string; isVeg?: boolean; restaurantId?: string }) {
    const qb = this.foods
      .createQueryBuilder('f')
      .leftJoinAndSelect('f.category', 'category')
      .leftJoinAndSelect('f.restaurant', 'restaurant');

    if (dto.search) {
      qb.andWhere('LOWER(f.name) LIKE LOWER(:q)', { q: `%${dto.search}%` });
    }
    if (dto.category) {
      qb.andWhere('f.categoryId = :cat', { cat: dto.category });
    }
    if (dto.restaurantId) {
      qb.andWhere('f.restaurantId = :rid', { rid: dto.restaurantId });
    }
    if (typeof dto.isVeg === 'boolean') {
      qb.andWhere('f.isVeg = :veg', { veg: dto.isVeg });
    }

    qb.orderBy('f.rating', 'DESC');
    return paginate(qb, dto.page, dto.limit);
  }

  async findBestsellers(limit = 20) {
    return this.foods.find({
      where: { isBestseller: true, isAvailable: true },
      take: limit,
      order: { rating: 'DESC' },
      relations: ['restaurant'],
    });
  }
}
