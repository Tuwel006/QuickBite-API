# QuickBite API 🍔

A production-ready backend for the **QuickBite** food delivery mobile application, built with NestJS, TypeORM, and PostgreSQL.

> Drop-in REST API for any iOS / Android client (works out-of-the-box with SwiftUI). Designed to be extended with payment gateways, push notifications, and real-time order tracking.

---

## 🚀 Tech Stack

- **NestJS 10** — modular, scalable server framework
- **TypeORM 0.3** — ORM with auto-loaded entities
- **PostgreSQL 15** — relational database
- **Redis** — OTP storage and caching
- **JWT (access + refresh)** — stateless authentication
- **Swagger** — full OpenAPI 3.0 docs at `/docs`
- **class-validator / class-transformer** — request validation
- **Helmet, Compression, Throttler** — security & rate-limiting
- **Winston** — structured logging

---

## 📦 Project Structure

```
src/
├── app.module.ts                # Root module
├── main.ts                      # Bootstrap + Swagger setup
├── common/                      # Cross-cutting concerns
│   ├── decorators/              # @GetUser, @Public, ...
│   ├── dto/                     # Shared DTOs (pagination, ...)
│   ├── enums/                   # OrderStatus, PaymentMethod, ...
│   ├── exceptions/              # Custom HTTP exceptions
│   ├── filters/                 # Global AllExceptionsFilter
│   ├── guards/                  # JwtAuthGuard, JwtRefreshGuard
│   ├── interceptors/            # Response & Logging interceptors
│   ├── strategies/              # Passport JWT strategies
│   ├── services/                # RedisService
│   └── redis.module.ts          # Global Redis module
├── config/                      # TypeORM + App config
├── database/
│   ├── entities/                # All TypeORM entities
│   └── seed/                    # Seed script (300+ foods, etc.)
└── modules/
    ├── auth/                    # Phone OTP + JWT
    ├── users/                   # Profile CRUD
    ├── categories/              # Food categories
    ├── restaurants/             # List, popular, nearby, search, menu
    ├── foods/                   # Foods + reviews
    ├── cart/                    # Cart CRUD
    ├── orders/                  # Place & track orders
    ├── payments/                # Mock payment gateway
    ├── coupons/                 # Coupons list & apply
    ├── addresses/               # Delivery addresses
    ├── favorites/               # Favorite foods
    ├── reviews/                 # Reviews
    ├── banners/                 # Promotional banners
    ├── notifications/           # In-app notifications
    └── uploads/                 # Image upload (stub)
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- Node.js 18+
- PostgreSQL 13+ (running on `localhost:5432`)
- Redis 6+ (running on `localhost:6379`)

### 2. Install
```bash
npm install
```

### 3. Environment
Copy `.env.example` to `.env` and adjust as needed:
```bash
cp .env.example .env
```

### 4. Create the database
```sql
CREATE DATABASE quickbite;
```

### 5. Seed (creates schema + sample data)
```bash
npm run db:seed
```

### 6. Run
```bash
# Development (hot reload)
npm run start:dev

# Production
npm run build
npm run start:prod
```

The server starts at `http://localhost:3000/api/v1`
Swagger docs: `http://localhost:3000/docs`

---

## 🔑 Authentication Flow

```
1. POST /auth/send-otp        { "phone": "+919876543210" }
   → Receives devOtp in development (logged in production)

2. POST /auth/verify-otp      { "phone": "+919876543210", "otp": "123456" }
   → Returns { accessToken, refreshToken, user }

3. Use accessToken as: Authorization: Bearer <accessToken>

4. POST /auth/refresh         With refresh token
   → Returns new tokens

5. POST /auth/logout          With refresh token
```

OTP is stored in Redis (5-minute TTL) and as an audit row in Postgres. In development the OTP is also returned in the response for testing.

---

## 📚 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| **Auth** ||||
| POST | /auth/register | ❌ | Register with phone + password (returns tokens) |
| POST | /auth/login | ❌ | Login with phone + password |
| PATCH | /auth/change-password | ✅ | Change password (revokes refresh tokens) |
| POST | /auth/send-otp | ❌ | Send OTP to phone |
| POST | /auth/verify-otp | ❌ | Verify OTP, login/register |
| POST | /auth/refresh | 🔄 | Refresh access token |
| POST | /auth/logout | ✅ | Revoke refresh token |
| **Users** ||||
| GET | /users/me | ✅ | Current user profile |
| PATCH | /users/profile | ✅ | Update profile |
| DELETE | /users | ✅ | Delete account |
| **Categories** ||||
| GET | /categories | ❌ | List all categories |
| GET | /categories/:id | ❌ | Category detail |
| **Restaurants** ||||
| GET | /restaurants | ❌ | List (paginated, sortable, searchable) |
| GET | /restaurants/popular | ❌ | Popular restaurants |
| GET | /restaurants/nearby?lat=&lng=&radius= | ❌ | Nearby (Haversine SQL) |
| GET | /restaurants/search?q= | ❌ | Search by name/cuisine |
| GET | /restaurants/:id | ❌ | Restaurant detail |
| GET | /restaurants/:id/menu | ❌ | Restaurant menu |
| **Foods** ||||
| GET | /foods | ❌ | List foods (filters) |
| GET | /foods/bestsellers | ❌ | Bestseller foods |
| GET | /foods/:id | ❌ | Food detail |
| GET | /foods/:id/reviews | ❌ | Reviews for food |
| **Cart** ||||
| GET | /cart | ✅ | User cart |
| POST | /cart/items | ✅ | Add item |
| PATCH | /cart/items/:id | ✅ | Update quantity |
| DELETE | /cart/items/:id | ✅ | Remove item |
| DELETE | /cart/clear | ✅ | Clear cart |
| **Orders** ||||
| POST | /orders | ✅ | Place order |
| GET | /orders | ✅ | Order history |
| GET | /orders/:id | ✅ | Order detail |
| PATCH | /orders/:id/cancel | ✅ | Cancel order |
| **Payments** ||||
| (Internal, via Orders) | | | Mock gateway handles COD/UPI/Card |
| **Coupons** ||||
| GET | /coupons | ❌ | List coupons |
| POST | /coupons/apply | ❌ | Apply coupon |
| **Addresses** ||||
| GET | /addresses | ✅ | List addresses |
| POST | /addresses | ✅ | Create |
| PATCH | /addresses/:id | ✅ | Update |
| DELETE | /addresses/:id | ✅ | Delete |
| PUT | /addresses/default/:id | ✅ | Set default |
| **Favorites** ||||
| GET | /favorites | ✅ | List favorites |
| POST | /favorites/:foodId | ✅ | Add favorite |
| DELETE | /favorites/:foodId | ✅ | Remove favorite |
| **Reviews** ||||
| POST | /reviews | ✅ | Create review |
| **Banners** ||||
| GET | /banners | ❌ | Promotional banners |
| **Notifications** ||||
| GET | /notifications | ✅ | List notifications |
| PATCH | /notifications/:id/read | ✅ | Mark as read |
| PATCH | /notifications/read-all | ✅ | Mark all read |
| **Uploads** ||||
| POST | /uploads/image | ✅ | Upload image |

---

## 📨 Response Format

**Success**
```json
{
  "success": true,
  "message": "Resource fetched successfully",
  "data": { ... }
}
```

**Error**
```json
{
  "success": false,
  "message": "Resource not found",
  "errors": [ ],
  "path": "/api/v1/restaurants/abc",
  "timestamp": "2026-07-23T10:00:00.000Z"
}
```

---

## 🌱 Seed Data

Running `npm run db:seed` creates:

- **15 categories** (Pizza, Burger, Chinese, Biryani, Dessert, Cake, Coffee, Ice Cream, Rolls, Healthy, North Indian, South Indian, Sandwich, Pasta, Juices)
- **20 restaurants** (Burger King, KFC, McDonald's, Pizza Hut, Domino's, Subway, Starbucks, Wow Momo, Behrouz Biryani, Haldiram, Taco Bell, Barbeque Nation, Chai Point, Faasos, Bikanervala, Mainland China, Belgian Waffle Co., Natural Ice Cream, Paradise Biryani, Social)
- **300+ food items** linked to restaurants and categories
- **10 promotional banners**
- **10 coupons** (WELCOME50, FIRST100, BURGER30, PIZZA20, FREEDEL, CAKE40, COFFEE60, CHICKEN25, VEGGIE10, SUPER200)
- **30 users**, **addresses**, **cart data**, **favorites**, **order history**
- **500 reviews** (auto-calculated food ratings)

---

## 🧪 Sample Requests (cURL)

```bash
# 1. Send OTP
curl -X POST http://localhost:3000/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876543210"}'

# 2. Verify OTP (devOtp returned in development)
curl -X POST http://localhost:3000/api/v1/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876543210","otp":"123456"}'

# 3. Get restaurants (using access token)
curl http://localhost:3000/api/v1/restaurants?page=1&limit=10 \
  -H "Authorization: Bearer <ACCESS_TOKEN>"

# 4. Add to cart
curl -X POST http://localhost:3000/api/v1/cart/items \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"foodId":"<FOOD_UUID>","quantity":2}'

# 5. Place order
curl -X POST http://localhost:3000/api/v1/orders \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "addressId": "<ADDRESS_UUID>",
    "paymentMethod": "COD",
    "couponCode": "WELCOME50"
  }'
```

---

## 🛠️ Useful Scripts

```bash
npm run start:dev          # Dev server with hot reload
npm run build              # Compile TypeScript
npm run start:prod         # Run compiled JS
npm run db:seed            # Reset + seed database
npm run db:seed:reset      # Wipe all data
npm run lint               # ESLint
npm run format             # Prettier
```

---

## 🌍 Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | `development` \| `production` |
| `PORT` | `3000` | HTTP port |
| `API_PREFIX` | `api/v1` | Route prefix |
| `DB_HOST` / `DB_PORT` / `DB_USERNAME` / `DB_PASSWORD` / `DB_NAME` | localhost / 5432 / postgres / postgres / quickbite | PostgreSQL credentials |
| `DB_SYNCHRONIZE` | `true` | Auto-create schema (dev only) |
| `JWT_ACCESS_SECRET` | - | Access token secret |
| `JWT_REFRESH_SECRET` | - | Refresh token secret |
| `JWT_ACCESS_EXPIRES_IN` | `15m` | Access TTL |
| `JWT_REFRESH_EXPIRES_IN` | `7d` | Refresh TTL |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` / `REDIS_DB` | localhost / 6379 / empty / 0 | Redis config |
| `OTP_EXPIRES_IN` | `300` | OTP TTL (seconds) |
| `OTP_LENGTH` | `6` | OTP digit length |
| `THROTTLE_TTL` / `THROTTLE_LIMIT` | 60 / 100 | Rate limiting window |
| `CORS_ORIGIN` | `*` | CORS origin |

---

## 🛣️ Roadmap (drop-in extensions)

- **Payments**: Replace `PaymentsService.processPayment` with Razorpay / Stripe / PayPal SDKs. The `Payment` entity already tracks transaction IDs and gateway responses.
- **Push Notifications**: Hook `NotificationsService.create` into FCM / APNS.
- **Real-time Order Tracking**: Add `@WebSocketGateway()` for live driver location + status updates.
- **Image Upload**: Replace the stub `UploadsService` with S3 / Cloudinary streaming.
- **Email / SMS**: Add a Mailer module for receipts and order confirmations.

---

## 📝 License

MIT
