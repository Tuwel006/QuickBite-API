import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Address } from '@entities/address.entity';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class AddressesService {
  constructor(
    @InjectRepository(Address) private readonly addresses: Repository<Address>,
    private readonly dataSource: DataSource,
  ) {}

  async findAllByUser(userId: string) {
    return this.addresses.find({
      where: { userId },
      order: { isDefault: 'DESC', createdAt: 'DESC' },
    });
  }

  async findOne(userId: string, id: string) {
    const addr = await this.addresses.findOne({ where: { id, userId } });
    if (!addr) throw new ResourceNotFoundException('Address');
    return addr;
  }

  async create(userId: string, dto: CreateAddressDto) {
    return this.dataSource.transaction(async (manager) => {
      if (dto.isDefault) {
        await manager.update(Address, { userId, isDefault: true }, { isDefault: false });
      }
      const addr = manager.create(Address, { ...dto, userId });
      return manager.save(addr);
    });
  }

  async update(userId: string, id: string, dto: UpdateAddressDto) {
    return this.dataSource.transaction(async (manager) => {
      const addr = await manager.findOne(Address, { where: { id, userId } });
      if (!addr) throw new ResourceNotFoundException('Address');
      if (dto.isDefault) {
        await manager.update(Address, { userId, isDefault: true }, { isDefault: false });
      }
      Object.assign(addr, dto);
      return manager.save(addr);
    });
  }

  async remove(userId: string, id: string) {
    const addr = await this.addresses.findOne({ where: { id, userId } });
    if (!addr) throw new ResourceNotFoundException('Address');
    await this.addresses.remove(addr);
    return { message: 'Address deleted successfully' };
  }

  async makeDefault(userId: string, id: string) {
    return this.dataSource.transaction(async (manager) => {
      await manager.update(Address, { userId }, { isDefault: false });
      const addr = await manager.findOne(Address, { where: { id, userId } });
      if (!addr) throw new ResourceNotFoundException('Address');
      addr.isDefault = true;
      return manager.save(addr);
    });
  }
}
