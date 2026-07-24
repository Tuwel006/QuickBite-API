import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';
import {
  User,
  Category,
  Restaurant,
  Food,
  Review,
  Coupon,
  Banner,
  Notification,
  NotificationType,
  Address,
  Cart,
  CartItem,
  Order,
  OrderItem,
  Payment,
  Favorite,
  DiscountType,
  Otp,
  RefreshToken,
} from '../entities';
import { OrderStatus, PaymentMethod, PaymentStatus } from '../../common/enums';

dotenv.config({ path: path.join(__dirname, '..', '..', '..', '.env') });

const dataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'quickbite',
  entities: [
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
  ],
  synchronize: true,
});

const IMG = {
  pizza: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800',
  burger: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800',
  fries: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=800',
  biryani: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800',
  wings: 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=800',
  coffee: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800',
  cake: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800',
  shake: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=800',
  chinese: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=800',
  ice: 'https://images.unsplash.com/photo-1576506295286-5cda18df43e7?w=800',
  rolls: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=800',
  pasta: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=800',
  sandwich: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=800',
  healthy: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=800',
  juice: 'https://images.unsplash.com/photo-1613478223719-2ab802602423?w=800',
  northIndian: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800',
  southIndian: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=800',
  dessert: 'https://images.unsplash.com/photo-1551024506-0bccd828d307?w=800',
  restaurant: (slug: string) =>
    `https://source.unsplash.com/featured/?restaurant,${slug}`,
  logo: (n: string) =>
    `https://ui-avatars.com/api/?name=${encodeURIComponent(n)}&background=ff5722&color=fff&size=256`,
  banner: (n: number) =>
    `https://picsum.photos/seed/qbbanner${n}/1200/400`,
  user: (n: number) => `https://i.pravatar.cc/300?img=${(n % 70) + 1}`,
};

const PICK = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];

const CATEGORIES = [
  { name: 'Pizza', img: IMG.pizza, desc: 'Cheesy hand-tossed pizzas from your favourite brands.' },
  { name: 'Burger', img: IMG.burger, desc: 'Juicy burgers — veg, chicken, double stack and more.' },
  { name: 'Chinese', img: IMG.chinese, desc: 'Indo-Chinese favourites, noodles and Manchurian.' },
  { name: 'Biryani', img: IMG.biryani, desc: 'Dum-cooked biryani in veg, chicken and mutton varieties.' },
  { name: 'Dessert', img: IMG.dessert, desc: 'Brownies, pastries and sweet treats.' },
  { name: 'Cake', img: IMG.cake, desc: 'Birthday, chocolate and customised cakes.' },
  { name: 'Coffee', img: IMG.coffee, desc: 'Hot coffee, cold brew and espresso.' },
  { name: 'Ice Cream', img: IMG.ice, desc: 'Sundaes, scoops and milkshakes.' },
  { name: 'Rolls', img: IMG.rolls, desc: 'Wrap-it-up rolls and frankies.' },
  { name: 'Healthy', img: IMG.healthy, desc: 'Salad bowls, grain bowls and clean-eating.' },
  { name: 'North Indian', img: IMG.northIndian, desc: 'Dal makhani, butter chicken and tandoori.' },
  { name: 'South Indian', img: IMG.southIndian, desc: 'Dosa, idli, vada and filter coffee.' },
  { name: 'Sandwich', img: IMG.sandwich, desc: 'Grilled, loaded and toasted sandwiches.' },
  { name: 'Pasta', img: IMG.pasta, desc: 'Creamy Alfredo, red sauce and baked pasta.' },
  { name: 'Juices', img: IMG.juice, desc: 'Fresh fruit juices and coolers.' },
];

const RESTAURANTS = [
  { name: 'Burger King', cuisine: 'American', desc: 'Home of the Whopper. Flame-grilled since 1954.', isPopular: true, isFeatured: true },
  { name: 'KFC', cuisine: 'American', desc: 'Finger-lickin’ fried chicken & buckets.', isPopular: true, isFeatured: true },
  { name: "McDonald's", cuisine: 'American', desc: 'I’m lovin’ it — burgers, fries and shakes.', isPopular: true },
  { name: 'Pizza Hut', cuisine: 'Italian', desc: 'Pan pizza, pasta, and the iconic stuffed crust.', isPopular: true, isFeatured: true },
  { name: "Domino's Pizza", cuisine: 'Italian', desc: '30-minute delivery, hot pizzas.', isPopular: true, isFeatured: true },
  { name: 'Subway', cuisine: 'Healthy', desc: 'Eat fresh. Build your own sub.', isPopular: false },
  { name: 'Starbucks', cuisine: 'Beverages', desc: 'Coffee, Frappuccinos, and breakfast bites.', isPopular: true },
  { name: 'Wow Momo', cuisine: 'Chinese', desc: 'Momos, dimsum and quick bites.', isPopular: true },
  { name: 'Behrouz Biryani', cuisine: 'Indian', desc: 'Royal biryani experience.', isFeatured: true, isPopular: true },
  { name: 'Haldiram', cuisine: 'North Indian', desc: 'Pure vegetarian Indian thali and snacks.', isPopular: false },
  { name: 'Taco Bell', cuisine: 'Mexican', desc: 'Crunchy tacos, burritos and nachos.', isPopular: false },
  { name: 'Barbeque Nation', cuisine: 'BBQ', desc: 'Live grill buffet experience.', isPopular: true },
  { name: 'Chai Point', cuisine: 'Beverages', desc: 'Adrak chai, samosa and snacks.', isPopular: false },
  { name: 'Faasos', cuisine: 'Rolls', desc: 'Wraps and rolls, the wrap revolution.', isPopular: true },
  { name: 'Bikanervala', cuisine: 'Sweets', desc: 'Indian sweets, snacks and chaat.', isPopular: false },
  { name: 'Mainland China', cuisine: 'Chinese', desc: 'Authentic Chinese fine dine.', isPopular: false },
  { name: 'The Belgian Waffle Co.', cuisine: 'Dessert', desc: 'Brussels-style waffles and toppings.', isPopular: true },
  { name: 'Natural Ice Cream', cuisine: 'Dessert', desc: 'Natural fruit ice cream.', isPopular: true, isFeatured: true },
  { name: 'Paradise Biryani', cuisine: 'Indian', desc: 'Legendary Hyderabadi biryani.', isPopular: true, isFeatured: true },
  { name: 'Social', cuisine: 'Fusion', desc: 'Work, eat, drink and play.', isPopular: false },
];

const FOOD_TEMPLATES: Record<string, Array<{ name: string; desc: string; price: number; isVeg?: boolean; bestseller?: boolean }>> = {
  Pizza: [
    { name: 'Margherita Pizza', desc: 'Classic delight with 100% real mozzarella cheese', price: 199, bestseller: true },
    { name: 'Farmhouse Pizza', desc: 'A loaded pizza with veggies, mushrooms and paneer', price: 349, bestseller: true },
    { name: 'Pepperoni Pizza', desc: 'A classic peppy pizza loaded with spicy pepperoni', price: 399 },
    { name: 'Veggie Supreme', desc: 'Black olives, capsicum, onion, mushroom and corn', price: 329 },
    { name: 'BBQ Chicken Pizza', desc: 'Smoky BBQ sauce topped with grilled chicken', price: 449 },
    { name: 'Paneer Tikka Pizza', desc: 'Spicy paneer tikka chunks with mozzarella', price: 379 },
    { name: 'Cheese Burst Pizza', desc: 'Loaded with extra cheese inside the crust', price: 419 },
    { name: 'Mushroom Truffle Pizza', desc: 'Earthy mushrooms on a truffle cream base', price: 459 },
  ],
  Burger: [
    { name: 'Whopper', desc: 'Our signature Whopper with flame-grilled patty', price: 199, bestseller: true },
    { name: 'Chicken Burger', desc: 'Crispy chicken patty with lettuce and mayo', price: 149 },
    { name: 'Veg Burger', desc: 'Crunchy veg patty with melted cheese', price: 99, isVeg: true, bestseller: true },
    { name: 'Double Cheese Burger', desc: 'Two patties loaded with cheese', price: 249 },
    { name: 'Aloo Tikki Burger', desc: 'Indian-style spicy aloo patty', price: 79, isVeg: true },
    { name: 'Crispy Chicken Burger', desc: 'Crispy chicken fillet with tangy sauce', price: 179 },
    { name: 'Paneer King Burger', desc: 'Tandoori paneer with mint mayo', price: 169, isVeg: true },
    { name: 'Fish Burger', desc: 'Crispy fish with tartar sauce', price: 199 },
  ],
  Chinese: [
    { name: 'Veg Hakka Noodles', desc: 'Stir-fried noodles with fresh veggies', price: 149, isVeg: true },
    { name: 'Chicken Manchurian', desc: 'Crispy chicken in Manchurian sauce', price: 219 },
    { name: 'Veg Fried Rice', desc: 'Wok-tossed rice with vegetables', price: 139, isVeg: true },
    { name: 'Chilli Paneer', desc: 'Crispy paneer cubes in spicy chilli sauce', price: 199, isVeg: true },
    { name: 'Dragon Chicken', desc: 'Spicy Indo-Chinese chicken', price: 229 },
    { name: 'Spring Rolls', desc: 'Crispy rolls stuffed with veggies', price: 119, isVeg: true },
    { name: 'Schezwan Fried Rice', desc: 'Spicy Schezwan-style rice', price: 159, bestseller: true },
    { name: 'Honey Chilli Potato', desc: 'Sweet and spicy potato wedges', price: 129, isVeg: true },
  ],
  Biryani: [
    { name: 'Chicken Biryani', desc: 'Slow-cooked basmati rice with chicken', price: 249, bestseller: true },
    { name: 'Paneer Biryani', desc: 'Aromatic biryani with paneer cubes', price: 219, isVeg: true },
    { name: 'Mutton Biryani', desc: 'Tender mutton in dum-cooked biryani', price: 329 },
    { name: 'Veg Biryani', desc: 'Mixed veggies in saffron rice', price: 199, isVeg: true },
    { name: 'Egg Biryani', desc: 'Boiled eggs in fragrant masala rice', price: 189 },
    { name: 'Hyderabadi Dum Biryani', desc: 'Authentic Hyderabadi style', price: 279, bestseller: true },
    { name: 'Kolkata Biryani', desc: 'Bengali style with potato and boiled egg', price: 259 },
  ],
  Dessert: [
    { name: 'Chocolate Brownie', desc: 'Rich, gooey and warm', price: 99, bestseller: true, isVeg: true },
    { name: 'Gulab Jamun', desc: 'Soft milk dumplings in sugar syrup', price: 79, isVeg: true },
    { name: 'Rasmalai', desc: 'Cottage cheese discs in saffron milk', price: 119, isVeg: true },
    { name: 'Pastry', desc: 'Fresh cream pastry', price: 89, isVeg: true },
    { name: 'Tiramisu', desc: 'Coffee-flavoured Italian dessert', price: 199, isVeg: true },
    { name: 'Cheesecake', desc: 'New York style cheesecake', price: 249, isVeg: true },
  ],
  Cake: [
    { name: 'Chocolate Truffle Cake', desc: 'Dense chocolate layers', price: 599, bestseller: true, isVeg: true },
    { name: 'Vanilla Sponge Cake', desc: 'Light, fluffy and classic', price: 499, isVeg: true },
    { name: 'Red Velvet Cake', desc: 'Cream cheese frosting on red velvet', price: 649, isVeg: true },
    { name: 'Black Forest Cake', desc: 'Cherries and chocolate shavings', price: 549, isVeg: true },
    { name: 'Pineapple Cake', desc: 'Pineapple cream layers', price: 479, isVeg: true },
    { name: 'Butterscotch Cake', desc: 'Crunchy butterscotch bits', price: 569, isVeg: true },
  ],
  Coffee: [
    { name: 'Cold Coffee', desc: 'Chilled coffee with ice cream', price: 149, bestseller: true, isVeg: true },
    { name: 'Cappuccino', desc: 'Espresso with steamed milk foam', price: 169, isVeg: true },
    { name: 'Latte', desc: 'Smooth espresso with milk', price: 179, isVeg: true },
    { name: 'Mocha', desc: 'Espresso with chocolate and milk', price: 199, isVeg: true },
    { name: 'Americano', desc: 'Espresso with hot water', price: 139, isVeg: true },
    { name: 'Caramel Macchiato', desc: 'Vanilla, milk, espresso and caramel', price: 219, bestseller: true, isVeg: true },
  ],
  'Ice Cream': [
    { name: 'Vanilla Scoop', desc: 'Classic vanilla ice cream', price: 69, isVeg: true },
    { name: 'Chocolate Scoop', desc: 'Rich chocolate ice cream', price: 79, isVeg: true },
    { name: 'Strawberry Scoop', desc: 'Real strawberry ice cream', price: 79, isVeg: true },
    { name: 'Mango Scoop', desc: 'Alphonso mango', price: 89, bestseller: true, isVeg: true },
    { name: 'Chocolate Shake', desc: 'Thick shake with chocolate', price: 149, bestseller: true, isVeg: true },
    { name: 'Oreo Shake', desc: 'Crushed Oreo milkshake', price: 169, isVeg: true },
    { name: 'Brownie Sundae', desc: 'Brownie + ice cream + chocolate sauce', price: 199, isVeg: true },
  ],
  Rolls: [
    { name: 'Chicken Kathi Roll', desc: 'Tandoori chicken wrapped in rumali roti', price: 119 },
    { name: 'Paneer Roll', desc: 'Spicy paneer with onions', price: 99, isVeg: true },
    { name: 'Egg Roll', desc: 'Boiled egg and veggies wrapped', price: 89, bestseller: true },
    { name: 'Mutton Seekh Roll', desc: 'Seekh kebab in rumali roti', price: 159 },
    { name: 'Aloo Roll', desc: 'Spiced potato filling', price: 69, isVeg: true },
    { name: 'Chicken Tikka Roll', desc: 'Chicken tikka with onions and chutneys', price: 129, bestseller: true },
  ],
  Healthy: [
    { name: 'Quinoa Salad Bowl', desc: 'Quinoa, greens, feta, lemon dressing', price: 249, isVeg: true },
    { name: 'Grilled Chicken Salad', desc: 'Mixed greens with grilled chicken', price: 229 },
    { name: 'Avocado Toast', desc: 'Multigrain toast with smashed avocado', price: 199, isVeg: true },
    { name: 'Buddha Bowl', desc: 'Brown rice, veggies, tofu and tahini', price: 269, isVeg: true },
    { name: 'Protein Bowl', desc: 'Grilled chicken, brown rice, veggies', price: 289 },
    { name: 'Greek Yogurt Bowl', desc: 'Yogurt with honey, fruits and granola', price: 199, isVeg: true },
  ],
  'North Indian': [
    { name: 'Butter Chicken', desc: 'Tandoori chicken in creamy tomato gravy', price: 299, bestseller: true },
    { name: 'Dal Makhani', desc: 'Slow-cooked black lentils in cream', price: 219, isVeg: true },
    { name: 'Paneer Butter Masala', desc: 'Paneer cubes in rich tomato gravy', price: 249, isVeg: true },
    { name: 'Chicken Tikka', desc: 'Char-grilled chicken with spices', price: 269 },
    { name: 'Tandoori Roti', desc: 'Clay oven baked roti', price: 30, isVeg: true },
    { name: 'Naan', desc: 'Soft leavened flatbread', price: 50, isVeg: true, bestseller: true },
    { name: 'Kadai Paneer', desc: 'Paneer with bell peppers and Kadai masala', price: 259, isVeg: true },
  ],
  'South Indian': [
    { name: 'Masala Dosa', desc: 'Crispy dosa with potato filling', price: 149, bestseller: true, isVeg: true },
    { name: 'Idli Sambar', desc: 'Soft idlis with sambar and chutney', price: 99, isVeg: true },
    { name: 'Medu Vada', desc: 'Crispy lentil fritters', price: 89, isVeg: true },
    { name: 'Uttapam', desc: 'Thick pancake with veggies', price: 129, isVeg: true },
    { name: 'Rava Dosa', desc: 'Crispy semolina dosa', price: 159, isVeg: true },
    { name: 'Filter Coffee', desc: 'Traditional South Indian coffee', price: 49, isVeg: true, bestseller: true },
  ],
  Sandwich: [
    { name: 'Grilled Chicken Sandwich', desc: 'Chicken, cheese, lettuce and mayo', price: 179 },
    { name: 'Bombay Sandwich', desc: 'Layered veggies with green chutney', price: 119, isVeg: true },
    { name: 'Cheese Grilled Sandwich', desc: 'Loaded with three cheeses', price: 149, bestseller: true, isVeg: true },
    { name: 'Club Sandwich', desc: 'Triple-decker with chicken & veggies', price: 199 },
    { name: 'Paneer Tikka Sandwich', desc: 'Tandoori paneer with mint chutney', price: 169, isVeg: true },
    { name: 'Egg Mayo Sandwich', desc: 'Egg with creamy mayo', price: 129 },
  ],
  Pasta: [
    { name: 'Penne Alfredo', desc: 'Penne in creamy alfredo sauce', price: 229, isVeg: true },
    { name: 'Spaghetti Bolognese', desc: 'Spaghetti with minced meat sauce', price: 269 },
    { name: 'Mac and Cheese', desc: 'Macaroni in cheesy sauce', price: 219, bestseller: true, isVeg: true },
    { name: 'Arrabiata Pasta', desc: 'Spicy tomato sauce pasta', price: 199, isVeg: true },
    { name: 'Lasagna', desc: 'Layered pasta with meat and cheese', price: 299 },
    { name: 'Carbonara', desc: 'Creamy pasta with bacon', price: 279 },
  ],
  Juices: [
    { name: 'Sweet Lime Juice', desc: 'Fresh mosambi juice', price: 79, isVeg: true },
    { name: 'Orange Juice', desc: 'Fresh-squeezed orange', price: 99, isVeg: true, bestseller: true },
    { name: 'Watermelon Juice', desc: 'Refreshing watermelon', price: 89, isVeg: true },
    { name: 'Mango Juice', desc: 'Alphonso mango pulp', price: 109, isVeg: true },
    { name: 'Pomegranate Juice', desc: 'Fresh pomegranate', price: 129, isVeg: true },
    { name: 'Mixed Fruit Juice', desc: 'Seasonal mixed fruits', price: 119, isVeg: true },
  ],
};

const COUPONS = [
  { code: 'WELCOME50', desc: '50% off on your first order (max ₹150)', type: DiscountType.PERCENTAGE, value: 50, max: 150, min: 199, usageLimit: 1000 },
  { code: 'FIRST100', desc: 'Flat ₹100 off on orders above ₹299', type: DiscountType.FIXED, value: 100, max: 100, min: 299, usageLimit: 1000 },
  { code: 'BURGER30', desc: '30% off on Burger category (max ₹100)', type: DiscountType.PERCENTAGE, value: 30, max: 100, min: 149, usageLimit: 500 },
  { code: 'PIZZA20', desc: '20% off on Pizza category (max ₹80)', type: DiscountType.PERCENTAGE, value: 20, max: 80, min: 249, usageLimit: 500 },
  { code: 'FREEDEL', desc: 'Free delivery on any order', type: DiscountType.FIXED, value: 30, max: 30, min: 199, usageLimit: 1000 },
  { code: 'CAKE40', desc: '40% off on Cakes (max ₹200)', type: DiscountType.PERCENTAGE, value: 40, max: 200, min: 499, usageLimit: 200 },
  { code: 'COFFEE60', desc: '60% off on Coffee (max ₹80)', type: DiscountType.PERCENTAGE, value: 60, max: 80, min: 99, usageLimit: 1000 },
  { code: 'CHICKEN25', desc: 'Flat ₹25 off on chicken dishes', type: DiscountType.FIXED, value: 25, max: 25, min: 199, usageLimit: 1000 },
  { code: 'VEGGIE10', desc: '10% off on veg orders', type: DiscountType.PERCENTAGE, value: 10, max: 50, min: 149, usageLimit: 2000 },
  { code: 'SUPER200', desc: 'Flat ₹200 off on orders above ₹999', type: DiscountType.FIXED, value: 200, max: 200, min: 999, usageLimit: 500 },
];

const BANNERS = [
  { title: '50% OFF on first order', image: IMG.banner(1), order: 1 },
  { title: 'Free delivery this weekend', image: IMG.banner(2), order: 2 },
  { title: 'Buy 1 Get 1 on Burgers', image: IMG.banner(3), order: 3 },
  { title: 'Pizza Mania — Flat ₹100 off', image: IMG.banner(4), order: 4 },
  { title: 'Biryani Festival', image: IMG.banner(5), order: 5 },
  { title: 'New on QuickBite', image: IMG.banner(6), order: 6 },
  { title: 'Coffee Happy Hours 4-6 PM', image: IMG.banner(7), order: 7 },
  { title: 'Healthy Bowls @ ₹149', image: IMG.banner(8), order: 8 },
  { title: 'Order Cake for Birthdays', image: IMG.banner(9), order: 9 },
  { title: 'QuickBite Premium', image: IMG.banner(10), order: 10 },
];

const COMMENT_SAMPLES = [
  'Tasted amazing! Will order again.',
  'Fresh and delicious. Great portion size.',
  'Good taste but slightly cold on delivery.',
  'Worth every penny. Loved it.',
  'Decent for the price.',
  'Crave-worthy! Best in the area.',
  'Not bad, but could be better.',
  'Felt like restaurant-style quality.',
  'Super flavorful, my family loved it.',
  'Quick delivery and tasty.',
  'Better than expected.',
  'A bit too oily for my taste.',
  'Cheesy and satisfying.',
  'Will definitely reorder.',
  'My go-to comfort food.',
];

async function run() {
  await dataSource.initialize();
  console.log('📦 DataSource initialized');

  const userRepo = dataSource.getRepository(User);
  const categoryRepo = dataSource.getRepository(Category);
  const restaurantRepo = dataSource.getRepository(Restaurant);
  const foodRepo = dataSource.getRepository(Food);
  const reviewRepo = dataSource.getRepository(Review);
  const couponRepo = dataSource.getRepository(Coupon);
  const bannerRepo = dataSource.getRepository(Banner);
  const notifRepo = dataSource.getRepository(Notification);
  const addressRepo = dataSource.getRepository(Address);
  const cartRepo = dataSource.getRepository(Cart);
  const cartItemRepo = dataSource.getRepository(CartItem);
  const orderRepo = dataSource.getRepository(Order);
  const orderItemRepo = dataSource.getRepository(OrderItem);
  const paymentRepo = dataSource.getRepository(Payment);
  const favoriteRepo = dataSource.getRepository(Favorite);

  // Wipe data (TRUNCATE CASCADE handles FK order)
  console.log('🧹 Cleaning previous data...');
  await dataSource.query(
    'TRUNCATE TABLE "payments","order_items","orders","cart_items","carts","favorites","reviews","foods","addresses","notifications","restaurants","categories","coupons","banners","otps","refresh_tokens","users" RESTART IDENTITY CASCADE',
  );

  // Categories
  console.log('🗂️  Seeding categories...');
  const categories = await categoryRepo.save(
    CATEGORIES.map((c) =>
      categoryRepo.create({ name: c.name, image: c.img, description: c.desc, isActive: true }),
    ),
  );

  // Restaurants
  console.log('🍔 Seeding restaurants...');
  const cityCoords: Record<string, [number, number]> = {
    Mumbai: [19.076, 72.8777],
    Delhi: [28.7041, 77.1025],
    Bangalore: [12.9716, 77.5946],
    Hyderabad: [17.385, 78.4867],
    Pune: [18.5204, 73.8567],
  };
  const cities = Object.keys(cityCoords);

  const restaurants: Restaurant[] = [];
  for (let i = 0; i < RESTAURANTS.length; i++) {
    const r = RESTAURANTS[i];
    const city = cities[i % cities.length];
    const [lat, lng] = cityCoords[city];
    // Slight random offset
    const latitude = lat + (Math.random() - 0.5) * 0.08;
    const longitude = lng + (Math.random() - 0.5) * 0.08;

    const rest = restaurantRepo.create({
      name: r.name,
      description: r.desc,
      logo: IMG.logo(r.name),
      banner: IMG.restaurant(r.name.replace(/\s+/g, '-').toLowerCase()),
      cuisine: r.cuisine,
      cuisines: [r.cuisine],
      address: `${Math.floor(Math.random() * 200) + 1}, MG Road, ${city}`,
      city,
      rating: Number((4 + Math.random()).toFixed(2)),
      ratingCount: Math.floor(Math.random() * 1000) + 50,
      deliveryTime: `${20 + Math.floor(Math.random() * 20)}-${35 + Math.floor(Math.random() * 15)} mins`,
      deliveryFee: 30,
      minimumOrder: 0,
      latitude,
      longitude,
      isOpen: true,
      isPopular: r.isPopular ?? false,
      isFeatured: r.isFeatured ?? false,
    });
    restaurants.push(await restaurantRepo.save(rest));
  }

  // Foods
  console.log('🍕 Seeding foods (300+ items)...');
  const foods: Food[] = [];
  let foodCount = 0;
  while (foods.length < 300) {
    for (const rest of restaurants) {
      // Pick 1-3 categories per restaurant
      const numCats = Math.floor(Math.random() * 3) + 1;
      const restCats = [...categories].sort(() => Math.random() - 0.5).slice(0, numCats);

      for (const cat of restCats) {
        const templates = FOOD_TEMPLATES[cat.name] || [];
        for (const tmpl of templates) {
          if (foods.length >= 300) break;
          const isVeg = tmpl.isVeg ?? Math.random() > 0.5;
          const price = Math.round(tmpl.price * (0.9 + Math.random() * 0.3));
          const hasDiscount = Math.random() > 0.65;
          const food = foodRepo.create({
            name: `${tmpl.name}`,
            description: tmpl.desc,
            price,
            discountPrice: hasDiscount ? Math.round(price * 0.85) : null,
            image: cat.image,
            rating: Number((4 + Math.random()).toFixed(2)),
            ratingCount: Math.floor(Math.random() * 500),
            isVeg,
            isBestseller: tmpl.bestseller ?? Math.random() > 0.85,
            isAvailable: true,
            preparationTime: `${10 + Math.floor(Math.random() * 15)}-${20 + Math.floor(Math.random() * 15)} mins`,
            restaurantId: rest.id,
            categoryId: cat.id,
          });
          const saved = await foodRepo.save(food);
          foods.push(saved);
          foodCount++;
        }
        if (foods.length >= 300) break;
      }
      if (foods.length >= 300) break;
    }
    console.log(`   ...${foods.length} foods`);
  }
  console.log(`   total: ${foods.length}`);

  // Coupons
  console.log('🎟️  Seeding coupons...');
  await couponRepo.save(
    COUPONS.map((c) =>
      couponRepo.create({
        code: c.code,
        description: c.desc,
        discountType: c.type,
        discountValue: c.value,
        minOrderAmount: c.min,
        maxDiscountAmount: c.max,
        usageLimit: c.usageLimit,
        usedCount: 0,
        perUserLimit: 1,
        isActive: true,
        validUntil: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90),
      }),
    ),
  );

  // Banners
  console.log('🎨 Seeding banners...');
  await bannerRepo.save(
    BANNERS.map((b) =>
      bannerRepo.create({
        title: b.title,
        image: b.image,
        displayOrder: b.order,
        isActive: true,
      }),
    ),
  );

  // Users
  console.log('👥 Seeding users (30)...');
  const users: User[] = [];
  for (let i = 1; i <= 30; i++) {
    const u = userRepo.create({
      name: `User ${String(i).padStart(2, '0')}`,
      phone: `+9198765${String(10000 + i).slice(-5)}`,
      email: `user${i}@quickbite.test`,
      avatar: IMG.user(i),
      isVerified: true,
      signupMethod: i % 2 === 0 ? 'PASSWORD' : 'PHONE_OTP',
      password: await bcrypt.hash('123456', 10),
    });
    users.push(await userRepo.save(u));
  }

  // Addresses
  console.log('🏠 Seeding addresses...');
  const allAddresses: Address[] = [];
  for (const user of users) {
    const numAddr = Math.floor(Math.random() * 3) + 1;
    for (let a = 0; a < numAddr; a++) {
      const city = PICK(cities);
      const addr = addressRepo.create({
        userId: user.id,
        title: PICK(['Home', 'Work', 'Other']),
        house: `${Math.floor(Math.random() * 200) + 1}, ${PICK(['Sunshine Apartments', 'Green Park', 'Rose Villa', 'Palm Residency'])}`,
        landmark: PICK(['Near City Mall', 'Opposite Park', 'Backside Bus Stop', '']),
        city,
        state: PICK(['Maharashtra', 'Karnataka', 'Telangana', 'Delhi']),
        country: 'India',
        zipcode: `${110001 + Math.floor(Math.random() * 89999)}`,
        latitude: cityCoords[city][0] + (Math.random() - 0.5) * 0.1,
        longitude: cityCoords[city][1] + (Math.random() - 0.5) * 0.1,
        isDefault: a === 0,
      });
      allAddresses.push(await addressRepo.save(addr));
    }
  }

  // Notifications for first 10 users
  console.log('🔔 Seeding notifications...');
  const notifTemplates = [
    { title: 'Order Delivered', body: 'Your order #QB12345 has been delivered. Enjoy your meal!', type: NotificationType.ORDER },
    { title: 'Coupon Available', body: 'Use WELCOME50 for 50% off on your next order!', type: NotificationType.PROMOTION },
    { title: 'Payment Successful', body: 'Payment of ₹299 received for order #QB12345', type: NotificationType.PAYMENT },
    { title: 'Flash Sale!', body: 'Up to 60% off on selected restaurants for the next 3 hours.', type: NotificationType.PROMOTION },
    { title: 'Out for delivery', body: 'Your order is on the way. Track now.', type: NotificationType.ORDER },
  ];
  for (const u of users.slice(0, 10)) {
    for (const t of notifTemplates) {
      await notifRepo.save(
        notifRepo.create({
          userId: u.id,
          title: t.title,
          body: t.body,
          type: t.type,
          image: null,
          isRead: Math.random() > 0.5,
        }),
      );
    }
  }

  // Carts with items for some users
  console.log('🛒 Seeding carts...');
  for (const u of users.slice(0, 12)) {
    const rest = PICK(restaurants);
    const restFoods = foods.filter((f) => f.restaurantId === rest.id).slice(0, 8);
    const cart = await cartRepo.save(
      cartRepo.create({
        userId: u.id,
        restaurantId: rest.id,
        subtotal: 0,
        deliveryFee: 30,
        tax: 0,
        total: 0,
      }),
    );
    let subtotal = 0;
    const itemsToAdd: CartItem[] = [];
    const numItems = Math.floor(Math.random() * 3) + 1;
    for (let i = 0; i < numItems && restFoods[i]; i++) {
      const f = restFoods[i];
      const qty = Math.floor(Math.random() * 2) + 1;
      const unit = Number(f.discountPrice || f.price);
      const item = cartItemRepo.create({
        cartId: cart.id,
        foodId: f.id,
        quantity: qty,
        price: unit,
      });
      itemsToAdd.push(item);
      subtotal += unit * qty;
    }
    await cartItemRepo.save(itemsToAdd);
    const taxNum = Number((subtotal * 0.05).toFixed(2));
    cart.subtotal = Number(subtotal.toFixed(2));
    cart.tax = taxNum;
    cart.deliveryFee = 30;
    cart.total = Number((subtotal + 30 + taxNum).toFixed(2));
    await cartRepo.save(cart);
  }

  // Favorites
  console.log('💖 Seeding favorites...');
  for (const u of users) {
    const favFoods = [...foods].sort(() => Math.random() - 0.5).slice(0, Math.floor(Math.random() * 5) + 1);
    for (const f of favFoods) {
      try {
        await favoriteRepo.save(favoriteRepo.create({ userId: u.id, foodId: f.id }));
      } catch {}
    }
  }

  // Reviews (500)
  console.log('⭐ Seeding reviews (500)...');
  let reviewCount = 0;
  for (let i = 0; i < 500; i++) {
    const f = PICK(foods);
    const u = PICK(users);
    const rating = Math.floor(Math.random() * 3) + 3; // 3-5
    await reviewRepo.save(
      reviewRepo.create({
        foodId: f.id,
        restaurantId: f.restaurantId,
        userId: u.id,
        rating,
        comment: PICK(COMMENT_SAMPLES),
      }),
    );
    reviewCount++;
  }
  console.log(`   total: ${reviewCount}`);

  // Update food ratings
  console.log('📊 Recalculating food ratings...');
  for (const f of foods) {
    const revs = await reviewRepo.find({ where: { foodId: f.id } });
    if (revs.length) {
      f.rating = Number((revs.reduce((s, r) => s + r.rating, 0) / revs.length).toFixed(2));
      f.ratingCount = revs.length;
      await foodRepo.save(f);
    }
  }

  // Order history for some users
  console.log('📦 Seeding order history...');
  let orderCount = 0;
  for (const u of users.slice(0, 20)) {
    const numOrders = Math.floor(Math.random() * 4) + 1;
    for (let o = 0; o < numOrders; o++) {
      const rest = PICK(restaurants);
      const restFoods = foods.filter((f) => f.restaurantId === rest.id).slice(0, 6);
      if (!restFoods.length) continue;
      const numItems = Math.floor(Math.random() * 3) + 1;
      const chosenFoods = [...restFoods].sort(() => Math.random() - 0.5).slice(0, numItems);

      let subtotal = 0;
      const orderItems: OrderItem[] = chosenFoods.map((f) => {
        const qty = Math.floor(Math.random() * 2) + 1;
        const unit = Number(f.discountPrice || f.price);
        subtotal += unit * qty;
        return orderItemRepo.create({
          foodId: f.id,
          foodName: f.name,
          foodImage: f.image,
          quantity: qty,
          price: unit,
        });
      });

      const deliveryFee = 30;
      const tax = Number((subtotal * 0.05).toFixed(2));
      const total = Number((subtotal + deliveryFee + tax).toFixed(2));
      const addr = allAddresses.find((a) => a.userId === u.id);
      const status = PICK([
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERED,
        OrderStatus.DELIVERED,
        OrderStatus.CANCELLED,
        OrderStatus.OUT_FOR_DELIVERY,
      ]);

      const order = await orderRepo.save(
        orderRepo.create({
          orderNumber: `QB${Date.now()}${Math.floor(Math.random() * 1000)}_${orderCount}`,
          userId: u.id,
          restaurantId: rest.id,
          addressId: addr?.id,
          status,
          paymentMethod: PICK([PaymentMethod.COD, PaymentMethod.UPI, PaymentMethod.CREDIT_CARD]),
          subtotal,
          deliveryFee,
          tax,
          discount: 0,
          total,
          deliveryAddress: addr
            ? `${addr.house}, ${addr.city} ${addr.zipcode}`
            : '123, Test Address, Mumbai 400001',
          estimatedDeliveryTime: rest.deliveryTime,
          deliveredAt: status === OrderStatus.DELIVERED ? new Date() : null,
          cancelledAt: status === OrderStatus.CANCELLED ? new Date() : null,
          items: orderItems,
        }),
      );

      // Save order items with orderId
      for (const oi of orderItems) {
        oi.orderId = order.id;
      }
      await orderItemRepo.save(orderItems);

      await paymentRepo.save(
        paymentRepo.create({
          orderId: order.id,
          transactionId: `TXN_${uuid()}`,
          method: order.paymentMethod,
          status:
            order.status === OrderStatus.CANCELLED
              ? PaymentStatus.PENDING
              : PaymentStatus.SUCCESS,
          amount: total,
          paymentGateway: 'MOCK_GATEWAY',
          gatewayTransactionId: `GTW_${Date.now()}_${orderCount}`,
        }),
      );

      orderCount++;
    }
  }
  console.log(`   total: ${orderCount} orders`);

  console.log('✅ Seed complete!');
  await dataSource.destroy();
}

run().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
