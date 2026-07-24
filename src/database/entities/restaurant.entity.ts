import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { Food } from './food.entity';

@Entity('restaurants')
export class Restaurant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ length: 500, nullable: true })
  logo: string;

  @Column({ length: 500, nullable: true })
  banner: string;

  @Column({ length: 200, nullable: true })
  cuisine: string;

  @Column({ type: 'simple-array', nullable: true })
  cuisines: string[];

  @Column({ length: 200, nullable: true })
  address: string;

  @Column({ length: 100, nullable: true })
  city: string;

  @Column('double precision', { default: 0 })
  rating: number;

  @Column({ default: 0 })
  ratingCount: number;

  @Column({ length: 50, default: '25-35 mins' })
  deliveryTime: string;

  @Column('decimal', { precision: 10, scale: 2, default: 30.0 })
  deliveryFee: number;

  @Column('decimal', { precision: 10, scale: 2, default: 0.0 })
  minimumOrder: number;

  @Column('double precision', { nullable: true })
  latitude: number;

  @Column('double precision', { nullable: true })
  longitude: number;

  @Column({ default: true })
  isOpen: boolean;

  @Column({ default: false })
  isPopular: boolean;

  @Column({ default: false })
  isFeatured: boolean;

  @OneToMany(() => Food, (food) => food.restaurant)
  foods: Food[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date;
}
