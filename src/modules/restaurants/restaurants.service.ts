import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Restaurant } from '@entities/restaurant.entity';
import { FindRestaurantsDto, NearbyRestaurantsDto } from './dto/restaurant.dto';
import { paginate } from '@common/utils/pagination';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class RestaurantsService {
  constructor(
    @InjectRepository(Restaurant) private readonly restaurants: Repository<Restaurant>,
  ) {}

  async findAll(dto: FindRestaurantsDto) {
    const { search, sortBy, sortOrder, isOpen, page, limit } = dto;
    const qb = this.restaurants
      .createQueryBuilder('r')
      .where('r.deletedAt IS NULL');

    if (search) {
      qb.andWhere(
        '(LOWER(r.name) LIKE LOWER(:search) OR LOWER(r.cuisine) LIKE LOWER(:search) OR LOWER(r.cuisines::text) LIKE LOWER(:search))',
        { search: `%${search}%` },
      );
    }
    if (typeof isOpen === 'boolean') {
      qb.andWhere('r.isOpen = :isOpen', { isOpen });
    }

    const allowedSort = ['rating', 'deliveryTime', 'deliveryFee', 'minimumOrder', 'createdAt', 'name'];
    const sort = allowedSort.includes(sortBy) ? sortBy : 'rating';
    qb.orderBy(`r.${sort}`, (sortOrder as 'ASC' | 'DESC') || 'DESC');

    return paginate(qb, page, limit);
  }

  async findOne(id: string) {
    const r = await this.restaurants.findOne({ where: { id } });
    if (!r) throw new ResourceNotFoundException('Restaurant');
    return r;
  }

  async popular(limit = 10) {
    return this.restaurants.find({
      where: { isPopular: true },
      take: limit,
      order: { rating: 'DESC' },
    });
  }

  async nearby(dto: NearbyRestaurantsDto) {
    const { latitude, longitude, radius = 5, limit = 20 } = dto;
    if (!latitude || !longitude) {
      return this.popular(limit);
    }

    // Haversine SQL for PostgreSQL
    const qb = this.restaurants
      .createQueryBuilder('r')
      .where('r.deletedAt IS NULL')
      .andWhere('r.latitude IS NOT NULL AND r.longitude IS NOT NULL')
      .addSelect(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(r.latitude))
            * cos(radians(r.longitude) - radians(:lng))
            + sin(radians(:lat)) * sin(radians(r.latitude))
          )
        )`,
        'distance',
      )
      .setParameters({ lat: latitude, lng: longitude })
      .andWhere(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(r.latitude))
            * cos(radians(r.longitude) - radians(:lng))
            + sin(radians(:lat)) * sin(radians(r.latitude))
          )
        ) <= :radius`,
        { radius },
      )
      .orderBy('distance', 'ASC')
      .take(limit);

    const { entities } = await qb.getRawAndEntities();
    return entities;
  }

  async search(query: string, limit = 20) {
    return this.restaurants
      .createQueryBuilder('r')
      .where('r.deletedAt IS NULL')
      .andWhere(
        '(LOWER(r.name) LIKE LOWER(:q) OR LOWER(r.cuisine) LIKE LOWER(:q) OR LOWER(r.cuisines::text) LIKE LOWER(:q))',
        { q: `%${query}%` },
      )
      .take(limit)
      .getMany();
  }
}
