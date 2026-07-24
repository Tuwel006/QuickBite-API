import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '@entities/user.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async getProfile(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundException('User');
    return {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      avatar: user.avatar,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundException('User');
    Object.assign(user, dto);
    await this.users.save(user);
    return this.getProfile(userId);
  }

  async deleteAccount(userId: string) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundException('User');
    await this.users.softRemove(user);
    return { message: 'Account deleted successfully' };
  }
}
