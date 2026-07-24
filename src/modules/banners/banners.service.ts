import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Banner } from '@entities/banner.entity';

@Injectable()
export class BannersService {
  constructor(@InjectRepository(Banner) private readonly banners: Repository<Banner>) {}

  async findAll() {
    return this.banners.find({
      where: { isActive: true },
      order: { displayOrder: 'ASC' },
    });
  }
}
