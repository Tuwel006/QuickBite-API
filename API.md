# QuickBite API Reference

> **Base URL:** `http://localhost:3000/api/v1`
> **Swagger UI:** `http://localhost:3000/docs`
> **OpenAPI JSON:** `http://localhost:3000/docs-json`

---

## 📑 Table of Contents

1. [Conventions](#-conventions)
2. [Authentication](#1-authentication)
3. [Users](#2-users)
4. [Categories](#3-categories)
5. [Restaurants](#4-restaurants)
6. [Foods](#5-foods)
7. [Cart](#6-cart)
8. [Orders](#7-orders)
9. [Payments (internal)](#8-payments-internal)
10. [Coupons](#9-coupons)
11. [Addresses](#10-addresses)
12. [Favorites](#11-favorites)
13. [Reviews](#12-reviews)
14. [Banners](#13-banners)
15. [Notifications](#14-notifications)
16. [Uploads](#15-uploads)

---

## 📐 Conventions

### Auth header
Protected routes require `Authorization: Bearer <accessToken>`.
Refresh routes require `Authorization: Bearer <refreshToken>`.
Some routes accept **either** access token **or** skip auth via `@Public()`.

### Response envelope

**Success:**
```json
{
  "success": true,
  "message": "Success",
  "data": { ... }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Resource not found",
  "errors": [ "field must be ..." ],
  "path": "/api/v1/restaurants/abc",
  "timestamp": "2026-07-23T11:00:00.000Z"
}
```

### Status codes
| Code | Meaning |
|------|---------|
| 200 | OK (GET, PATCH) |
| 201 / 200 | Created (POST) |
| 400 | Bad request / validation / business rule |
| 401 | Missing or invalid token |
| 404 | Not found |
| 429 | Rate limited (100 req/min/IP) |
| 500 | Internal server error |

### Pagination
All list endpoints accept `?page=1&limit=20` (limit capped at 100).
Filtered list endpoints also accept `?search=&sortBy=&sortOrder=ASC|DESC`.

### Date format
All timestamps are ISO 8601 UTC (`2026-07-23T05:57:24.665Z`).
Numeric money fields come back as **strings** (Postgres `numeric`) — convert to `Number()` on the client.

---

## 1. Authentication

Module: `src/modules/auth` · Two ways to sign in:
- **Phone OTP** — stateless, sends a code via Redis (with DB fallback)
- **Phone + Password** — bcrypt-hashed credentials, suitable for SwiftUI form login

Both paths return the same JWT access (15m) + refresh (7d) tokens. Refresh tokens are persisted in `refresh_tokens` and revocable.

### 1.1 Register (phone + password)

**Public** · `POST /auth/register`

Create a new account with phone, name, and a 6-character-minimum password.

**Request body:**
```json
{
  "phone": "+919876500999",
  "name": "Test User",
  "password": "Test@1234",
  "email": "test@quickbite.dev",
  "avatar": "https://i.pravatar.cc/300"
}
```

**Validation:**
- `phone` matches `/^\+?[1-9]\d{6,14}$/`
- `name` 2–100 chars
- `password` ≥ 6 chars (bcrypt-hashed server-side with `BCRYPT_ROUNDS` rounds)
- `email` valid email (optional)
- `avatar` any string (optional)

**Response 200:**
```json
{
  "success": true, "message": "Resource created successfully",
  "data": {
    "user": {
      "id": "uuid",
      "name": "Test User",
      "phone": "+919876500999",
      "email": "test@quickbite.dev",
      "avatar": null,
      "isVerified": true,
      "signupMethod": "PASSWORD"
    },
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "accessExpiresIn": "15m",
    "refreshExpiresIn": "7d",
    "tokenType": "Bearer"
  }
}
```

**cURL:**
```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876500999","name":"Test","password":"Test@1234"}'
```

**Error 400:** `An account with this phone already exists. Please login instead.`

---

### 1.2 Login (phone + password)

**Public** · `POST /auth/login`

Sign in with an existing password-based account. The user is looked up by phone and the bcrypt comparison runs against the stored hash.

**Request body:**
```json
{
  "phone": "+919876500999",
  "password": "Test@1234"
}
```

**Response 200:** Identical shape to `/auth/register` data.

**Error 401:** `Invalid phone or password`

**cURL:**
```bash
curl -X POST http://localhost:3000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876500999","password":"Test@1234"}'
```

---

### 1.3 Change password

**Bearer `<accessToken>`** · `PATCH /auth/change-password`

Verify the user's current password, set a new one, and **revoke all existing refresh tokens** (forces re-login on other devices).

**Request body:**
```json
{
  "currentPassword": "OldPass@123",
  "newPassword": "NewPass@456"
}
```

**Validation:**
- `currentPassword` must match (bcrypt compare)
- `newPassword` ≥ 6 chars

**Response 200:**
```json
{
  "success": true, "message": "Resource updated successfully",
  "data": { "message": "Password changed successfully. Please log in again." }
}
```

**Error 401:** `Current password is incorrect`
**Error 400:** `No password set on this account. Use OTP login instead.`

---

### 1.4 Send OTP (alternative OTP-based login)

**Public** · `POST /auth/send-otp`

Generate a 6-digit OTP, store in Redis (TTL 5min, falls back to DB), and return it in development (logs to console in production).

**Request body:**
```json
{
  "phone": "+919876543210"
}
```

**Validation:** `phone` must match `/^\+?[1-9]\d{6,14}$/`.

**Response 200:**
```json
{
  "success": true,
  "message": "Resource created successfully",
  "data": {
    "expiresIn": 300,
    "devOtp": "268121"
  }
}
```
> `devOtp` is omitted in production.

**cURL:**
```bash
curl -X POST http://localhost:3000/api/v1/auth/send-otp \
  -H "Content-Type: application/json" \
  -d '{"phone":"+919876543210"}'
```

---

### 1.5 Verify OTP / Login

Verifies OTP against Redis (falls back to DB), creates the user on first login, and issues access + refresh tokens.

**Request body:**
```json
{
  "phone": "+919876543210",
  "otp": "268121"
}
```

**Validation:** `otp` length 4–6.

**Public** · `POST /auth/verify-otp`

Verifies OTP against Redis (falls back to DB), creates the user on first login, and issues access + refresh tokens.

**Request body:**
```json
{
  "phone": "+919876543210",
  "otp": "268121"
}
```

**Validation:** `otp` length 4–6.

**Response 200:**
```json
{
  "success": true,
  "message": "Resource created successfully",
  "data": {
    "user": {
      "id": "e2e59446-4e2e-4ee2-af44-908be1a75a7d",
      "name": "User 3210",
      "phone": "+919876543210",
      "email": null,
      "avatar": null,
      "isVerified": true,
      "signupMethod": "PHONE_OTP"
    },
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "eyJhbGciOi...",
    "accessExpiresIn": "15m",
    "refreshExpiresIn": "7d",
    "tokenType": "Bearer"
  }
}
```

**Error 401:** Invalid or expired OTP.

---

### 1.6 Refresh access token

**Public · Bearer `<refreshToken>`** · `POST /auth/refresh`

Validates refresh JWT against the persisted token row, revokes the previous refresh token, and issues a fresh pair.

**Response 200:**
```json
{
  "success": true,
  "message": "Resource created successfully",
  "data": {
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "accessExpiresIn": "15m",
    "refreshExpiresIn": "7d",
    "tokenType": "Bearer"
  }
}
```

**Error 401:** Invalid / revoked refresh token.

---

### 1.7 Logout

**Bearer `<accessToken>`** · `POST /auth/logout`

Revokes the refresh token (rotates credentials).

**Request body:**
```json
{ "refreshToken": "eyJ..." }
```

**Response 200:**
```json
{
  "success": true,
  "message": "Resource deleted successfully",
  "data": { "message": "Logged out successfully" }
}
```

---

### 1.8 Health check

**Public** · `GET /auth/health`

**Response 200:**
```json
{ "success": true, "message": "Success",
  "data": { "status": "ok", "service": "quickbite-auth" } }
```

---

## 2. Users

Module: `src/modules/users` · Profile CRUD with soft-delete.

### 2.1 Get current profile

**Bearer** · `GET /users/me`

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": "uuid",
    "name": "User 3210",
    "phone": "+919876543210",
    "email": null,
    "avatar": null,
    "isVerified": true,
    "createdAt": "2026-07-23T06:20:38.590Z",
    "updatedAt": "2026-07-23T06:20:38.590Z"
  }
}
```

---

### 2.2 Update profile

**Bearer** · `PATCH /users/profile`

**Request body (all fields optional):**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "avatar": "https://i.pravatar.cc/300"
}
```

**Validation:** `name` 2–100 chars; `email` valid email; `avatar` any string.

**Response 200:** Same shape as `/users/me`.

---

### 2.3 Delete account

**Bearer** · `DELETE /users`

Soft-deletes the user (`deletedAt` set). All related data is preserved but the user is hidden from queries.

**Response 200:**
```json
{ "success": true, "message": "Resource deleted successfully",
  "data": { "message": "Account deleted successfully" } }
```

---

## 3. Categories

Module: `src/modules/categories` · Public, no auth.

### 3.1 List categories

**Public** · `GET /categories`

Returns all active categories ordered by name.

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": "uuid",
      "name": "Pizza",
      "image": "https://images.unsplash.com/photo-...",
      "description": "Cheesy hand-tossed pizzas from your favourite brands.",
      "isActive": true,
      "createdAt": "2026-07-23T05:57:24.665Z",
      "updatedAt": "2026-07-23T05:57:24.665Z"
    }
  ]
}
```

15 seeded categories: Pizza, Burger, Chinese, Biryani, Dessert, Cake, Coffee, Ice Cream, Rolls, Healthy, North Indian, South Indian, Sandwich, Pasta, Juices.

---

### 3.2 Get single category

**Public** · `GET /categories/:id`

**Response 200:** Same shape as list item above.

---

## 4. Restaurants

Module: `src/modules/restaurants` · Public listing, with search, sort, pagination, and Haversine-based nearby.

### 4.1 List restaurants (paginated, sortable, searchable)

**Public** · `GET /restaurants`

**Query parameters:**
| Param | Type | Default | Notes |
|-------|------|---------|-------|
| `page` | int | 1 | ≥ 1 |
| `limit` | int | 20 | 1–100 |
| `search` | string | – | Matches name, cuisine, cuisines |
| `sortBy` | string | `rating` | One of: `rating`, `deliveryTime`, `deliveryFee`, `minimumOrder`, `createdAt`, `name` |
| `sortOrder` | string | `DESC` | `ASC` or `DESC` |
| `isOpen` | bool | – | Filter open only |

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": {
    "items": [
      {
        "id": "uuid",
        "name": "Bikanervala",
        "description": "Indian sweets, snacks and chaat.",
        "logo": "https://ui-avatars.com/api/?name=Bikanervala&...",
        "banner": "https://source.unsplash.com/featured/?restaurant,bikanervala",
        "cuisine": "Sweets",
        "cuisines": ["Sweets"],
        "address": "76, MG Road, Pune",
        "city": "Pune",
        "rating": 4.9,
        "ratingCount": 198,
        "deliveryTime": "25-46 mins",
        "deliveryFee": "30.00",
        "minimumOrder": "0.00",
        "latitude": 18.545,
        "longitude": 73.836,
        "isOpen": true,
        "isPopular": false,
        "isFeatured": false
      }
    ],
    "meta": { "total": 20, "page": 1, "limit": 20, "totalPages": 1 }
  }
}
```

---

### 4.2 Popular restaurants

**Public** · `GET /restaurants/popular`

Returns 10 popular restaurants, sorted by rating DESC.

**Response 200:** `{ data: [ Restaurant, … ] }`

---

### 4.3 Nearby restaurants

**Public** · `GET /restaurants/nearby`

PostgreSQL Haversine formula — sorts by distance.

**Query parameters:**
| Param | Type | Default | Notes |
|-------|------|---------|-------|
| `latitude` | float | 28.6139 | Required for true distance |
| `longitude` | float | 77.209 | Required for true distance |
| `radius` | float | 5 | km |
| `limit` | int | 20 | |

If `latitude`/`longitude` are missing, falls back to popular.

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": [
    { "id": "uuid", "name": "Mainland China", ... }
  ]
}
```

---

### 4.4 Search restaurants

**Public** · `GET /restaurants/search?q=burger`

Case-insensitive search across `name`, `cuisine`, and `cuisines`.

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": [
    { "id": "uuid", "name": "Burger King", ... }
  ]
}
```

---

### 4.5 Restaurant detail

**Public** · `GET /restaurants/:id`

**Response 200:** Full restaurant object.

---

### 4.6 Restaurant menu

**Public** · `GET /restaurants/:id/menu`

Returns the restaurant's foods as the menu, sorted by bestseller then rating.

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": [
    {
      "id": "uuid",
      "name": "Mac and Cheese",
      "description": "Macaroni in cheesy sauce",
      "price": "224.00",
      "discountPrice": "190.00",
      "image": "...",
      "rating": 4.7,
      "ratingCount": 0,
      "isVeg": true,
      "isBestseller": true,
      "isAvailable": true,
      "preparationTime": "12-29 mins",
      "restaurantId": "uuid",
      "categoryId": "uuid",
      "category": { "id": "uuid", "name": "Pasta", ... }
    }
  ]
}
```

---

## 5. Foods

Module: `src/modules/foods` · Food catalog.

### 5.1 List foods

**Public** · `GET /foods`

**Query parameters:**
| Param | Type | Notes |
|-------|------|-------|
| `page` | int | default 1 |
| `limit` | int | default 20 |
| `search` | string | name match |
| `category` | string | category UUID |
| `restaurantId` | string | filter by restaurant |
| `isVeg` | bool | true for veg-only |

**Response 200:** `{ data: { items: [...], meta: { total, page, limit, totalPages } } }`

---

### 5.2 Bestseller foods

**Public** · `GET /foods/bestsellers`

Returns 20 bestsellers ordered by rating.

---

### 5.3 Food detail

**Public** · `GET /foods/:id`

Includes `restaurant` and `category` relations.

**Response 200:** Full Food entity.

---

### 5.4 Reviews for a food

**Public** · `GET /foods/:id/reviews`

Returns up to 50 reviews for the food, with `user` embedded (name, avatar).

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": [
    {
      "id": "uuid",
      "rating": 5,
      "comment": "Better than expected.",
      "userId": "uuid",
      "foodId": "uuid",
      "restaurantId": "uuid",
      "createdAt": "2026-07-23T...",
      "user": { "id": "uuid", "name": "User 05", "avatar": "https://..." }
    }
  ]
}
```

---

## 6. Cart

Module: `src/modules/cart` · Single-restaurant cart with auto-recalculated totals.

### 6.1 Get current cart

**Bearer** · `GET /cart`

Returns the user's cart (auto-created if none). Includes `items[].food.restaurant`.

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": {
    "id": "uuid",
    "subtotal": "494.00",
    "deliveryFee": "30.00",
    "tax": "24.70",
    "discount": "0.00",
    "total": "548.70",
    "couponCode": null,
    "userId": "uuid",
    "restaurantId": "uuid",
    "items": [
      { "id":"uuid","quantity":2,"price":"247.00",
        "foodId":"uuid","cartId":"uuid","food": { ... } }
    ]
  }
}
```

---

### 6.2 Add item

**Bearer** · `POST /cart/items`

**Request body:**
```json
{ "foodId": "uuid", "quantity": 2, "specialInstructions": "extra spicy" }
```

**Validation:** `quantity` ≥ 1.

**Behaviour:**
- Auto-creates the cart if none exists.
- If cart already has items from another restaurant → **400** with message asking to clear cart.
- Uses `discountPrice` if set, else `price`.

**Response 200:** Same shape as `/cart`.

**Error 404:** Food not found.
**Error 400:** Food unavailable, or cross-restaurant conflict.

---

### 6.3 Update item quantity

**Bearer** · `PATCH /cart/items/:id`

**Request body:**
```json
{ "quantity": 3 }
```

**Response 200:** Updated cart.

---

### 6.4 Remove item

**Bearer** · `DELETE /cart/items/:id`

**Response 200:** Updated cart. If empty, `restaurantId` is cleared.

---

### 6.5 Clear cart

**Bearer** · `DELETE /cart/clear`

Empties items, zeros totals, drops restaurant + coupon.

**Response 200:**
```json
{ "success": true, "message": "Resource deleted successfully",
  "data": { "message": "Cart cleared successfully" } }
```

---

## 7. Orders

Module: `src/modules/orders` · Order placement is fully transactional (cart → order → items → payment).

### Order statuses

| Status | Meaning |
|--------|---------|
| `PENDING` | Just placed |
| `CONFIRMED` | Restaurant accepted |
| `PREPARING` | Being cooked |
| `OUT_FOR_DELIVERY` | On the way |
| `DELIVERED` | Final |
| `CANCELLED` | Cancelled |

### Payment methods

`COD`, `UPI`, `CREDIT_CARD`, `DEBIT_CARD`.

---

### 7.1 Place order

**Bearer** · `POST /orders`

**Request body:**
```json
{
  "addressId": "uuid",
  "paymentMethod": "COD",
  "couponCode": "WELCOME50",
  "specialInstructions": "Ring bell twice"
}
```

**Behaviour (all wrapped in a single DB transaction):**
1. Validate cart is non-empty.
2. Validate `addressId` belongs to the user.
3. Build order from cart totals (subtotal, tax, delivery fee).
4. If `couponCode` provided, apply discount and recompute total.
5. Snapshot food `name` + `image` into each `OrderItem`.
6. Build + persist a mock `Payment` row.
7. Increment coupon `usedCount`.
8. Clear the cart.

**Response 200:**
```json
{
  "success": true, "message": "Resource created successfully",
  "data": {
    "id": "uuid",
    "orderNumber": "ORD178480782803670",
    "status": "PENDING",
    "paymentMethod": "UPI",
    "subtotal": "741.00",
    "deliveryFee": "30.00",
    "tax": "37.05",
    "discount": "0.00",
    "total": "808.05",
    "deliveryAddress": "99 Test, Mumbai, MH 400001",
    "estimatedDeliveryTime": "30-48 mins",
    "items": [
      {
        "id":"uuid","quantity":3,"price":"247.00",
        "foodName":"Caramel Macchiato","foodImage":"https://...",
        "foodId":"uuid","food": { ...full Food object... }
      }
    ],
    "payment": {
      "id":"uuid","transactionId":"TXN_...",
      "method":"UPI","status":"SUCCESS","amount":"808.05",
      "paymentGateway":"MOCK_UPI","gatewayTransactionId":"GTW_..."
    }
  }
}
```

**Error 400:** Empty cart, address not found, etc.

---

### 7.2 Order history

**Bearer** · `GET /orders?page=1&limit=20`

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": {
    "items": [ ...Order with items + restaurant + payment... ],
    "meta": { "total": 5, "page": 1, "limit": 20, "totalPages": 1 }
  }
}
```

---

### 7.3 Order detail

**Bearer** · `GET /orders/:id`

**Response 200:** Full order with items, restaurant, address, payment.

---

### 7.4 Cancel order

**Bearer** · `PATCH /orders/:id/cancel`

**Request body:**
```json
{ "reason": "Changed my mind" }
```

**Behaviour:** Allowed in `PENDING`, `CONFIRMED`, `PREPARING`. Sets `status = CANCELLED`, `cancelledAt = now()`, stores `cancellationReason`.

**Response 200:** Updated order.

**Error 400:** If status is `DELIVERED`, `CANCELLED`, or `OUT_FOR_DELIVERY`.

---

## 8. Payments (internal)

Module: `src/modules/payments` · Mock gateway for COD / UPI / Credit / Debit card. No public endpoints — invoked inside `POST /orders`.

In production, replace `PaymentsService.buildPayment` with a Razorpay/Stripe/PayPal integration that:
- Creates a payment intent / order on the gateway.
- Stores the gateway's `transactionId` / `payment_link` on the `Payment` row.
- Updates `status` based on webhook events.

Payment lifecycle:
```
PENDING → SUCCESS
        ↘ FAILED
        ↘ REFUNDED
```

---

## 9. Coupons

Module: `src/modules/coupons` · Public listing and validation.

### 9.1 List coupons

**Public** · `GET /coupons`

Returns all active coupons.

**10 seeded coupons:**
| Code | Type | Value | Min Order | Cap |
|------|------|-------|-----------|-----|
| `WELCOME50` | PERCENTAGE | 50% | ₹199 | ₹150 |
| `FIRST100` | FIXED | ₹100 | ₹299 | ₹100 |
| `BURGER30` | PERCENTAGE | 30% | ₹149 | ₹100 |
| `PIZZA20` | PERCENTAGE | 20% | ₹249 | ₹80 |
| `FREEDEL` | FIXED | ₹30 (delivery) | ₹199 | ₹30 |
| `CAKE40` | PERCENTAGE | 40% | ₹499 | ₹200 |
| `COFFEE60` | PERCENTAGE | 60% | ₹99 | ₹80 |
| `CHICKEN25` | FIXED | ₹25 | ₹199 | ₹25 |
| `VEGGIE10` | PERCENTAGE | 10% | ₹149 | ₹50 |
| `SUPER200` | FIXED | ₹200 | ₹999 | ₹200 |

**Response 200:** Array of coupons.

---

### 9.2 Apply coupon

**Public** · `POST /coupons/apply`

Validates the code against the supplied subtotal and returns the discount amount (without creating an order).

**Request body:**
```json
{ "code": "WELCOME50", "subtotal": 500 }
```

**Response 200:**
```json
{
  "success": true, "message": "Resource created successfully",
  "data": {
    "code": "WELCOME50",
    "description": "50% off on your first order (max ₹150)",
    "discountType": "PERCENTAGE",
    "discountValue": "50.00",
    "discountAmount": 150
  }
}
```

**Error 400:** Min order not met, code expired, usage limit reached.
**Error 404:** Coupon not found.

---

## 10. Addresses

Module: `src/modules/addresses` · Delivery addresses with `isDefault` toggle (transaction-safe).

### 10.1 List addresses

**Bearer** · `GET /addresses`

**Response 200:** Array sorted by `isDefault DESC, createdAt DESC`.

---

### 10.2 Create address

**Bearer** · `POST /addresses`

**Request body:**
```json
{
  "title": "Home",
  "house": "123, Sunshine Apartments",
  "landmark": "Near City Mall",
  "city": "Mumbai",
  "state": "Maharashtra",
  "country": "India",
  "zipcode": "400001",
  "latitude": 19.076,
  "longitude": 72.8777,
  "isDefault": true
}
```

**Validation:** `house`, `city`, `state`, `zipcode` required. `latitude`/`longitude` must be valid lat/lng.

**Behaviour:** If `isDefault=true`, all other addresses for the user are un-defaulted atomically.

**Response 200:** Full address entity.

---

### 10.3 Update address

**Bearer** · `PATCH /addresses/:id`

Same body as create. Same `isDefault` rule applies.

---

### 10.4 Delete address

**Bearer** · `DELETE /addresses/:id`

**Response 200:** `{ message: "Address deleted successfully" }`

---

### 10.5 Set default address

**Bearer** · `PUT /addresses/default/:id`

Un-defaults all other addresses, makes the given one default.

**Response 200:** Updated address.

---

## 11. Favorites

Module: `src/modules/favorites` · Favorite foods.

### 11.1 List favorites

**Bearer** · `GET /favorites`

Returns food objects (with restaurant + category embedded).

**Response 200:** `[ Food, Food, … ]`

---

### 11.2 Add favorite

**Bearer** · `POST /favorites`

**Request body:**
```json
{ "foodId": "uuid" }
```

**Response 200:** Favorite entity.

**Idempotent:** Returns existing favorite if already added.

---

### 11.3 Remove favorite

**Bearer** · `DELETE /favorites/:id`

`id` is the **favorite's** UUID (not the food's UUID).

**Response 200:** `{ message: "Removed from favorites" }`

---

## 12. Reviews

Module: `src/modules/reviews` · 1–5 star reviews with auto-aggregated food rating.

### 12.1 Create review

**Bearer** · `POST /reviews`

**Request body:**
```json
{
  "foodId": "uuid",
  "rating": 5,
  "comment": "Tasty!"
}
```

**Validation:** `rating` 1–5, `comment` ≤ 1000 chars.

**Side effect:** Recalculates `food.rating` (avg) and `food.ratingCount` (count).

**Response 200:** Saved review with `user` relation.

---

### Read reviews for a food

See **5.4 Reviews for a food** above (`GET /foods/:id/reviews` — public).

---

## 13. Banners

Module: `src/modules/banners` · Public promotional carousel.

### 13.1 List banners

**Public** · `GET /banners`

Returns active banners sorted by `displayOrder ASC`.

**Response 200:**
```json
{
  "success": true, "message": "Success",
  "data": [
    {
      "id":"uuid",
      "title":"50% OFF on first order",
      "image":"https://picsum.photos/seed/qbbanner1/1200/400",
      "redirectUrl":null,
      "displayOrder":1,
      "isActive":true
    }
  ]
}
```

10 seeded banners.

---

## 14. Notifications

Module: `src/modules/notifications` · In-app notifications.

Notification types: `ORDER`, `PROMOTION`, `PAYMENT`, `GENERAL`.

### 14.1 List notifications

**Bearer** · `GET /notifications`

Returns up to 50 most recent, ordered DESC.

---

### 14.2 Mark single notification read

**Bearer** · `PATCH /notifications/:id/read`

**Response 200:** `{ message: "Marked as read" }`

---

### 14.3 Mark all read

**Bearer** · `PATCH /notifications/read-all`

**Response 200:** `{ message: "All notifications marked as read" }`

> **Roadmap:** Replace the in-app service with a push-notification dispatcher (FCM / APNS). The `data` JSONB column on each notification already supports payload for transport.

---

## 15. Uploads

Module: `src/modules/uploads` · Stub image upload.

### 15.1 Upload image

**Bearer** · `POST /uploads/image` · `multipart/form-data`

**Body:** Form field `file` (binary).

**Current behaviour:** Returns a randomly-generated Picsum URL (mock).

**Response 200:**
```json
{
  "success": true, "message": "Resource created successfully",
  "data": { "url": "https://picsum.photos/seed/1721728800000/600/400" }
}
```

> **Roadmap:** Stream to S3 / Cloudinary and return the hosted CDN URL.

---

## 🔍 Health & Discovery

| Endpoint | Notes |
|---|---|
| `GET /api/v1/auth/health` | Quick liveness check |
| `GET /docs` | Swagger UI with `persistAuthorization` |
| `GET /docs-json` | OpenAPI 3 JSON spec for code-gen (TypeScript / Swift clients) |

---

## 🧰 Error Catalog

| Status | `message` | Trigger |
|--------|-----------|---------|
| 400 | `Validation failed` | class-validator rejects the DTO |
| 400 | `OTP has expired. Please request a new one` | Redis lookup failed |
| 400 | `Invalid OTP code` | Code mismatch |
| 400 | `Your cart already contains items from another restaurant. Clear cart first.` | Mixed-restaurant cart |
| 400 | `Your cart is empty` | Placing order with empty cart |
| 400 | `Order cannot be cancelled in status …` | Bad status transition |
| 400 | `Minimum order amount is …` | Coupon min-order not met |
| 400 | `Coupon usage limit reached` | Coupon exhausted |
| 401 | `Unauthorized access` / `Invalid or expired OTP` | Token or OTP rejected |
| 404 | `Resource not found` (`<Entity name>`) | lookups against wrong id |
| 429 | `ThrottlerException: Too Many Requests` | > 100 req/min/IP |

---

## 📱 SwiftUI Integration Tips

- Send `Authorization: Bearer <token>` on every authenticated call.
- Treat numeric money fields as `String` and convert with `Double(value) ?? 0` for display.
- Use `/docs-json` to generate a Swift `URLRequest`/`Codable` client via [swift-openapi-generator](https://github.com/apollographql/oas2swift) or hand-roll with the schemas above.
- The seed user phones are `+9198765xxxxx` — useful for demo logins.

---

*Last updated 2026-07-23 · QuickBite v1.0.0*
