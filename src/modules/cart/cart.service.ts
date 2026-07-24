import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Cart } from '@entities/cart.entity';
import { CartItem } from '@entities/cart-item.entity';
import { Food } from '@entities/food.entity';
import { AddCartItemDto, UpdateCartItemDto } from './dto/cart.dto';
import { BusinessLogicException, ResourceNotFoundException } from '@common/exceptions/custom.exceptions';

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart) private readonly carts: Repository<Cart>,
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    @InjectRepository(Food) private readonly foods: Repository<Food>,
    private readonly dataSource: DataSource,
  ) {}

  private async getOrCreateCart(userId: string): Promise<Cart> {
    let cart = await this.carts.findOne({
      where: { userId },
      relations: ['items', 'items.food'],
      order: { createdAt: 'DESC' },
    });
    if (!cart) {
      cart = this.carts.create({ userId, items: [] });
      cart = await this.carts.save(cart);
    }
    return cart;
  }

  private recalculateTotals(cart: Cart, deliveryFee = 30, taxPercent = 5) {
    const subtotal = (cart.items || []).reduce(
      (sum, item) => sum + Number(item.price) * item.quantity,
      0,
    );
    cart.subtotal = Number(subtotal.toFixed(2));
    cart.deliveryFee = subtotal > 0 ? deliveryFee : 0;
    cart.tax = Number(((subtotal * taxPercent) / 100).toFixed(2));
    cart.total = Number(
      (cart.subtotal + cart.deliveryFee + cart.tax - (cart.discount || 0)).toFixed(2),
    );
  }

  async getCart(userId: string) {
    const cart = await this.getOrCreateCart(userId);
    await this.recalculateAndSave(cart);
    return this.carts.findOne({
      where: { id: cart.id },
      relations: ['items', 'items.food', 'items.food.restaurant', 'restaurant'],
    });
  }

  private async recalculateAndSave(cart: Cart) {
    this.recalculateTotals(cart);
    await this.carts.save(cart);
  }

  async addItem(userId: string, dto: AddCartItemDto) {
    const food = await this.foods.findOne({
      where: { id: dto.foodId },
      relations: ['restaurant'],
    });
    if (!food) throw new ResourceNotFoundException('Food');
    if (!food.isAvailable) throw new BusinessLogicException('Food is not available');

    return this.dataSource.transaction(async (manager) => {
      const cartRepo = manager.getRepository(Cart);
      const itemRepo = manager.getRepository(CartItem);

      let cart = await cartRepo.findOne({
        where: { userId },
        relations: ['items'],
      });
      if (!cart) {
        cart = cartRepo.create({ userId, items: [] });
        cart = await cartRepo.save(cart);
      }

      // Single-restaurant enforcement — if items present, must match restaurant
      if (cart.restaurantId && cart.restaurantId !== food.restaurantId) {
        throw new BusinessLogicException(
          'Your cart already contains items from another restaurant. Clear cart first.',
        );
      }

      // Update restaurant if cart is empty
      if (!cart.restaurantId) {
        cart.restaurantId = food.restaurantId;
        await cartRepo.save(cart);
      }

      const existing = cart.items?.find((it) => it.foodId === food.id);
      const unitPrice = Number(food.discountPrice || food.price);

      if (existing) {
        existing.quantity = (existing.quantity || 0) + dto.quantity;
        existing.price = unitPrice;
        await itemRepo.save(existing);
      } else {
        const item = itemRepo.create({
          cartId: cart.id,
          foodId: food.id,
          quantity: dto.quantity,
          price: unitPrice,
          specialInstructions: dto.specialInstructions,
        });
        await itemRepo.save(item);
      }

      const refreshed = await cartRepo.findOne({
        where: { id: cart.id },
        relations: ['items'],
      });
      this.recalculateTotals(refreshed);
      await cartRepo.save(refreshed);

      return cartRepo.findOne({
        where: { id: cart.id },
        relations: ['items', 'items.food', 'items.food.restaurant', 'restaurant'],
      });
    });
  }

  async updateItem(userId: string, itemId: string, dto: UpdateCartItemDto) {
    return this.dataSource.transaction(async (manager) => {
      const itemRepo = manager.getRepository(CartItem);
      const cartRepo = manager.getRepository(Cart);

      const item = await itemRepo.findOne({
        where: { id: itemId },
        relations: ['cart'],
      });
      if (!item || item.cart.userId !== userId) {
        throw new ResourceNotFoundException('Cart item');
      }
      item.quantity = dto.quantity;
      await itemRepo.save(item);

      const cart = await cartRepo.findOne({
        where: { id: item.cartId },
        relations: ['items'],
      });
      this.recalculateTotals(cart);
      await cartRepo.save(cart);

      return cartRepo.findOne({
        where: { id: cart.id },
        relations: ['items', 'items.food', 'items.food.restaurant', 'restaurant'],
      });
    });
  }

  async removeItem(userId: string, itemId: string) {
    return this.dataSource.transaction(async (manager) => {
      const itemRepo = manager.getRepository(CartItem);
      const cartRepo = manager.getRepository(Cart);

      const item = await itemRepo.findOne({
        where: { id: itemId },
        relations: ['cart'],
      });
      if (!item || item.cart.userId !== userId) {
        throw new ResourceNotFoundException('Cart item');
      }
      await itemRepo.remove(item);

      const cart = await cartRepo.findOne({
        where: { id: item.cartId },
        relations: ['items'],
      });
      this.recalculateTotals(cart);
      // If empty, clear restaurant assignment
      if (!cart.items || cart.items.length === 0) {
        cart.restaurantId = null;
      }
      await cartRepo.save(cart);

      return cartRepo.findOne({
        where: { id: cart.id },
        relations: ['items', 'items.food', 'items.food.restaurant', 'restaurant'],
      });
    });
  }

  async clear(userId: string) {
    const cart = await this.carts.findOne({
      where: { userId },
      relations: ['items'],
    });
    if (cart) {
      if (cart.items?.length) {
        await this.items.remove(cart.items);
      }
      cart.subtotal = 0;
      cart.deliveryFee = 0;
      cart.tax = 0;
      cart.total = 0;
      cart.discount = 0;
      cart.restaurantId = null;
      cart.couponCode = null;
      await this.carts.save(cart);
    }
    return { message: 'Cart cleared successfully' };
  }
}
