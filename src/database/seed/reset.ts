import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import {
  User,
  Address,
  Category,
  Restaurant,
  Food,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Payment,
  Favorite,
  Review,
  Coupon,
  Banner,
  Notification,
  Otp,
  RefreshToken,
} from '../entities';

dotenv.config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'quickbite',
  entities: [
    User, Address, Category, Restaurant, Food, Cart, CartItem,
    Order, OrderItem, Payment, Favorite, Review, Coupon,
    Banner, Notification, Otp, RefreshToken,
  ],
  synchronize: true,
});

(async () => {
  await ds.initialize();
  console.log('🧹 Dropping all data...');
  await ds.query('TRUNCATE TABLE "payments","order_items","orders","cart_items","carts","favorites","reviews","foods","addresses","notifications","restaurants","categories","coupons","banners","otps","refresh_tokens","users" CASCADE');
  console.log('✅ Done. Run `npm run db:seed` to reseed.');
  await ds.destroy();
})().catch((e) => { console.error(e); process.exit(1); });
