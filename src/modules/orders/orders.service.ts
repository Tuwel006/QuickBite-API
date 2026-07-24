import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { v4 as uuid } from 'uuid';
import { Order } from '@entities/order.entity';
import { OrderItem } from '@entities/order-item.entity';
import { Cart } from '@entities/cart.entity';
import { CartItem } from '@entities/cart-item.entity';
import { Address } from '@entities/address.entity';
import { Food } from '@entities/food.entity';
import { Restaurant } from '@entities/restaurant.entity';
import { Coupon, DiscountType } from '@entities/coupon.entity';
import { OrderStatus, PaymentMethod } from '@common/enums';
import { CancelOrderDto, CreateOrderDto } from './dto/order.dto';
import { PaymentsService } from '../payments/payments.service';
import {
  BusinessLogicException,
  ResourceNotFoundException,
} from '@common/exceptions/custom.exceptions';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Coupon) private readonly coupons: Repository<Coupon>,
    private readonly payments: PaymentsService,
    private readonly dataSource: DataSource,
  ) {}

  async create(userId: string, dto: CreateOrderDto) {
    return this.dataSource.transaction(async (manager) => {
      const cart = await manager.findOne(Cart, {
        where: { userId },
        relations: ['items', 'items.food', 'items.food.restaurant'],
      });
      if (!cart || !cart.items || cart.items.length === 0) {
        throw new BusinessLogicException('Your cart is empty');
      }

      const address = await manager.findOne(Address, { where: { id: dto.addressId, userId } });
      if (!address) throw new ResourceNotFoundException('Address');

      const restaurantId = cart.items[0].food.restaurantId;
      const restaurant = await manager.findOne(Restaurant, { where: { id: restaurantId } });
      if (!restaurant) throw new ResourceNotFoundException('Restaurant');

      // Create order
      const orderNumber = `ORD${Date.now()}${Math.floor(Math.random() * 1000)}`;
      let order = manager.create(Order, {
        orderNumber,
        userId,
        restaurantId,
        addressId: address.id,
        status: OrderStatus.PENDING,
        paymentMethod: dto.paymentMethod,
        subtotal: cart.subtotal,
        deliveryFee: cart.deliveryFee,
        tax: cart.tax,
        total: cart.total,
        deliveryAddress: `${address.house}, ${address.landmark ? address.landmark + ', ' : ''}${address.city}, ${address.state} ${address.zipcode}`,
        specialInstructions: dto.specialInstructions,
        estimatedDeliveryTime: restaurant.deliveryTime,
        couponCode: dto.couponCode,
      });

      // Apply coupon if provided
      if (dto.couponCode) {
        const coupon = await manager.findOne(Coupon, {
          where: { code: dto.couponCode.toUpperCase(), isActive: true },
        });
        if (coupon) {
          let discount = 0;
          if (coupon.discountType === DiscountType.PERCENTAGE) {
            discount = (Number(cart.subtotal) * Number(coupon.discountValue)) / 100;
            if (coupon.maxDiscountAmount > 0) {
              discount = Math.min(discount, Number(coupon.maxDiscountAmount));
            }
          } else {
            discount = Number(coupon.discountValue);
          }
          discount = Math.min(discount, Number(cart.subtotal));
          order.discount = Number(discount.toFixed(2));
          order.total = Number(
            (Number(cart.subtotal) + Number(cart.deliveryFee) + Number(cart.tax) - order.discount).toFixed(2),
          );
          order.couponCode = coupon.code;
        }
      }

      order = await manager.save(order);

      // Create order items, snapshot food name/image
      const orderItems = cart.items.map((item) =>
        manager.create(OrderItem, {
          orderId: order.id,
          foodId: item.foodId,
          foodName: item.food?.name || 'Item',
          foodImage: item.food?.image,
          quantity: item.quantity,
          price: item.price,
          specialInstructions: item.specialInstructions,
        }),
      );
      await manager.save(orderItems);

      // Build and save payment inside the same transaction
      const payment = await this.payments.buildPayment(order, dto.paymentMethod);
      await manager.save(payment);

      // Clear the cart
      await manager.delete(CartItem, { cartId: cart.id });
      cart.subtotal = 0;
      cart.deliveryFee = 0;
      cart.tax = 0;
      cart.total = 0;
      cart.discount = 0;
      cart.restaurantId = null;
      cart.couponCode = null;
      await manager.save(cart);

      // Increment coupon usage
      if (order.couponCode) {
        await manager.increment(Coupon, { code: order.couponCode }, 'usedCount', 1);
      }

      return manager.findOne(Order, {
        where: { id: order.id },
        relations: ['items', 'items.food', 'restaurant', 'address', 'payment'],
      });
    });
  }

  async list(userId: string, page = 1, limit = 20) {
    const [items, total] = await this.orders.findAndCount({
      where: { userId },
      relations: ['items', 'restaurant', 'payment'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
    return {
      items,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async findOne(userId: string, id: string) {
    const order = await this.orders.findOne({
      where: { id, userId },
      relations: ['items', 'items.food', 'restaurant', 'address', 'payment'],
    });
    if (!order) throw new ResourceNotFoundException('Order');
    return order;
  }

  async cancel(userId: string, id: string, dto: CancelOrderDto) {
    const order = await this.orders.findOne({ where: { id, userId } });
    if (!order) throw new ResourceNotFoundException('Order');

    const cancellable = [
      OrderStatus.PENDING,
      OrderStatus.CONFIRMED,
      OrderStatus.PREPARING,
    ];
    if (!cancellable.includes(order.status)) {
      throw new BusinessLogicException(
        `Order cannot be cancelled in status ${order.status}`,
      );
    }

    order.status = OrderStatus.CANCELLED;
    order.cancelledAt = new Date();
    order.cancellationReason = dto.reason;
    return this.orders.save(order);
  }

  async updateStatus(id: string, status: OrderStatus) {
    const order = await this.orders.findOne({ where: { id } });
    if (!order) throw new ResourceNotFoundException('Order');
    order.status = status;
    if (status === OrderStatus.DELIVERED) {
      order.deliveredAt = new Date();
    }
    return this.orders.save(order);
  }
}
