import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Order } from './order.entity';
import { Food } from './food.entity';

@Entity('order_items')
export class OrderItem {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  quantity: number;

  @Column('decimal', { precision: 10, scale: 2 })
  price: number;

  @Column({ length: 200 })
  foodName: string;

  @Column({ length: 500, nullable: true })
  foodImage: string;

  @Column({ type: 'text', nullable: true })
  specialInstructions: string;

  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'orderId' })
  order: Order;

  @Column()
  orderId: string;

  @ManyToOne(() => Food, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'foodId' })
  food: Food;

  @Column({ nullable: true })
  foodId: string;

  @CreateDateColumn()
  createdAt: Date;
}
