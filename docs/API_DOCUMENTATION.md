# NORO — API & WebSocket Documentation

## 1. Base URL & Protocols
- **REST API Base URL**: `http://localhost:3000/api/v1`
- **Swagger Documentation (non-production)**: `http://localhost:3000/api/docs`
- **Health Check**: `GET /api/v1/health` *(Public)*
- **WebSocket Gateway**: `ws://localhost:3000/tracking`

---

## 2. Authentication API (`/auth`)

### Register Customer
`POST /api/v1/auth/register` *(Rate-limited)*
- **Body**: `{ "name": "Devi Kumar", "phone": "9876543210", "email": "customer@example.com", "password": "Customer@123456" }`
- **Response**: `201 Created` with JWT `accessToken`, `refreshToken`, and `user` object.

### Login
`POST /api/v1/auth/login` *(Rate-limited)*
- **Body**: `{ "identifier": "9876543210", "password": "Customer@123456" }` *(phone number or email)*
- **Response**: `200 OK` with `accessToken`, `refreshToken`, and `user` profile.

### Refresh Token
`POST /api/v1/auth/refresh`
- **Body**: `{ "refreshToken": "<token>" }`
- **Response**: `200 OK` with fresh `accessToken` and rotated `refreshToken`.

### Request Password Reset OTP
`POST /api/v1/auth/forgot-password` *(Rate-limited)*
- **Body**: `{ "identifier": "9876543210" }` *(phone or email)*
- **Response**: `200 OK` with generic confirmation message (`devOtp` returned only outside `NODE_ENV=production`; dispatches webhook when `OTP_WEBHOOK_URL` is configured).

### Complete Password Reset
`POST /api/v1/auth/reset-password` *(Rate-limited)*
- **Body**: `{ "identifier": "9876543210", "otp": "123456", "newPassword": "NewPassword123" }`
- **Response**: `200 OK` — updates password and revokes active refresh tokens.

### Change Password (Authenticated)
`POST /api/v1/auth/change-password` *(Bearer Auth Required)*
- **Body**: `{ "currentPassword": "...", "newPassword": "..." }`
- **Response**: `200 OK`

---

## 3. Orders & Reviews API (`/orders`)

### Create Delivery Order
`POST /api/v1/orders` *(Bearer Auth Required)*
- **Body**:
  ```json
  {
    "pickupAddress": "Parvathipuram, Nagercoil",
    "pickupLat": 8.1883,
    "pickupLng": 77.4119,
    "dropAddress": "Tower Junction, Nagercoil",
    "dropLat": 8.1804,
    "dropLng": 77.4334,
    "deliverySpeed": "EXPRESS",
    "vehicleType": "BIKE",
    "packageType": "SMALL_PARCEL",
    "packageWeightKg": 1.5,
    "paymentMethod": "UPI"
  }
  ```
- **Response**: `201 Created` with full order details, tracking number, and authoritative fare calculation.

### Track Order by Tracking Number
`GET /api/v1/orders/track/:trackingNumber` *(Public)*
- **Response**: `200 OK` with masked public tracking status, timeline events, coordinates, and assigned partner summary (without private PII).

### Submit / Read Order Review
- `POST /api/v1/orders/:id/review` *(Bearer Auth, `CUSTOMER`)* — Body: `{ "rating": 5, "comment": "Prompt delivery" }`
- `GET /api/v1/orders/:id/review` *(Bearer Auth Required)*

---

## 4. Dispatch & Offers API (`/dispatch`)

- `GET /api/v1/dispatch/offers` *(Bearer Auth, `PARTNER`)* — Lists active, non-expired direct `OFFERED` delivery assignments for the signed-in partner.
- `POST /api/v1/dispatch/accept/:orderId` *(Bearer Auth, `PARTNER`)* — Atomically claims an offered/available order.
- `POST /api/v1/dispatch/reject/:orderId` *(Bearer Auth, `PARTNER`)* — Declines an offered order.
- `POST /api/v1/dispatch/assign` *(Bearer Auth, `ADMIN` | `OPERATIONS`)* — Body: `{ "orderId": "<uuid>", "partnerId": "<uuid>" }`.

---

## 5. Pricing API (`/pricing`)

### Calculate Delivery Quote
`POST /api/v1/pricing/quote` *(Public)*
- **Body**:
  ```json
  {
    "pickupLat": 8.1883,
    "pickupLng": 77.4119,
    "dropLat": 8.1804,
    "dropLng": 77.4334,
    "vehicleType": "BIKE",
    "packageWeightKg": 2.0,
    "deliverySpeed": "STANDARD"
  }
  ```
- **Response**:
  ```json
  {
    "distanceKm": 2.6,
    "estimatedDurationMins": 12,
    "baseFarePaise": 5000,
    "distanceChargePaise": 2600,
    "weightChargePaise": 1000,
    "speedChargePaise": 0,
    "totalFarePaise": 8600,
    "totalFareRupees": 86,
    "currency": "INR",
    "ruleName": "BIKE_STANDARD"
  }
  ```

---

## 6. Payments & Uploads API

### Payments (`/payments`)
- `POST /api/v1/payments/intent` *(Bearer Auth Required)* — Body: `{ "orderId": "<uuid>", "method": "UPI", "idempotencyKey": "..." }`
- `POST /api/v1/payments/verify` *(Bearer Auth, Rate-limited)* — Body: `{ "paymentId": "<uuid>", "providerTxnId": "pay_xyz", "signature": "hex_sig" }`
- `POST /api/v1/payments/webhook` *(Public)* — Verifies `x-razorpay-signature` or `x-webhook-signature` against raw request body using HMAC-SHA256.
- `POST /api/v1/payments/refund` *(Bearer Auth, `ADMIN` | `OPERATIONS`)* — Body: `{ "paymentId": "<uuid>", "amountPaise": 16000, "reason": "..." }`

### File Uploads (`/uploads`)
- `POST /api/v1/uploads?category=kyc|pod|general` *(Bearer Auth, `multipart/form-data`)*
- Accepts JPEG, PNG, WEBP, and PDF up to **5 MB** (`field: file`). Uses local disk (`UPLOAD_DIR`) or remote webhook (`STORAGE_DRIVER=remote`).

---

## 7. Real-Time Tracking WebSocket (`/tracking`)

Connect to namespace: `ws://localhost:3000/tracking` (pass JWT in Socket.IO `auth.token` when authenticated).

### Client -> Server Events
- **`join_order`**: `{ "orderId": "<uuid>", "trackingNumber": "<optional_for_public_tracking>" }` — Verifies order ownership/tracking access and subscribes to room `order:<orderId>`.
- **`update_location`**: *(Authenticated `PARTNER`)*
  ```json
  {
    "orderId": "<uuid>",
    "latitude": 8.1842,
    "longitude": 77.4221,
    "speed": 24.5,
    "heading": 180.0
  }
  ```

### Server -> Client Events
- **`location_update`**: Broadcast to room `order:<orderId>`:
  ```json
  {
    "orderId": "<uuid>",
    "latitude": 8.1842,
    "longitude": 77.4221,
    "speed": 24.5,
    "heading": 180.0,
    "recordedAt": "2026-12-14T09:00:00.000Z"
  }
  ```
