import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category } from '@entities/category.entity';

@Injectable()
export class CategoriesService {
  constructor(@InjectRepository(Category) private readonly categories: Repository<Category>) {}

  async findAll() {
    const items = await this.categories.find({
      where: { isActive: true },
      order: { name: 'ASC' },
    });
    return items;
  }

  async findOne(id: string) {
    return this.categories.findOne({ where: { id } });
  }

  async create(data: Partial<Category>) {
    const category = this.categories.create(data);
    return this.categories.save(category);
  }
}
