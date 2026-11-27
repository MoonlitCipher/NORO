# NORO — API & WebSocket Documentation

## 1. Base URL & Protocols
- **REST API Base URL**: `http://localhost:3000/api/v1`
- **Swagger Documentation**: `http://localhost:3000/api/docs`
- **WebSocket Gateway**: `ws://localhost:3000/tracking`

---

## 2. Authentication API (`/auth`)

### Register
`POST /api/v1/auth/register`
- **Body**: `{ "email": "user@example.com", "phone": "9876543210", "password": "SecretPassword123", "fullName": "John Doe", "role": "CUSTOMER" }`
- **Response**: `201 Created` with JWT `accessToken`, `refreshToken`, and `user` object.

### Login
`POST /api/v1/auth/login`
- **Body**: `{ "email": "user@example.com", "password": "SecretPassword123" }`
- **Response**: `200 OK` with tokens and profile.

### Refresh Token
`POST /api/v1/auth/refresh`
- **Body**: `{ "refreshToken": "<token>" }`
- **Response**: `200 OK` with fresh `accessToken` and rotated `refreshToken`.

---

## 3. Orders API (`/orders`)

### Create Delivery Order
`POST /api/v1/orders` *(Bearer Auth Required)*
- **Body**:
  ```json
  {
    "pickupAddress": "Sector 14, Gurugram",
    "dropAddress": "Cyber City, DLF Phase 2, Gurugram",
    "pickupLat": 28.4715,
    "pickupLng": 77.0520,
    "dropLat": 28.4900,
    "dropLng": 77.0900,
    "deliverySpeed": "STANDARD",
    "packageType": "PARCEL",
    "packageWeightKg": 1.5,
    "paymentMethod": "UPI"
  }
  ```
- **Response**: `201 Created` with full order details, tracking number, and price calculation.

### Track Order by Tracking Number
`GET /api/v1/orders/track/:trackingNumber` *(Public)*
- **Response**: `200 OK` with status, timeline events, and assigned partner info (without private details).

---

## 4. Pricing API (`/pricing`)

### Calculate Delivery Quote
`POST /api/v1/pricing/quote`
- **Body**:
  ```json
  {
    "pickupLat": 28.4715,
    "pickupLng": 77.0520,
    "dropLat": 28.4900,
    "dropLng": 77.0900,
    "packageType": "PARCEL",
    "packageWeightKg": 2.0,
    "deliverySpeed": "STANDARD"
  }
  ```
- **Response**:
  ```json
  {
    "distanceKm": 5.8,
    "durationMins": 18,
    "baseFareRupees": 50,
    "distanceFareRupees": 70,
    "weightFareRupees": 20,
    "speedFareRupees": 0,
    "totalFareRupees": 140,
    "totalFarePaise": 14000
  }
  ```

---

## 5. Payments API (`/payments`)

### Create Payment Intent
`POST /api/v1/payments/intent` *(Bearer Auth Required)*
- **Body**: `{ "orderId": "<uuid>", "method": "UPI" }`
- **Response**: `{ "id": "<payment_id>", "gatewayOrderId": "order_rzp_123", "razorpayKeyId": "rzp_test_..." }`

### Verify Payment
`POST /api/v1/payments/verify` *(Bearer Auth Required)*
- **Body**: `{ "paymentId": "<payment_id>", "providerTxnId": "pay_xyz", "signature": "hex_sig" }`
- **Response**: `200 OK`

### Webhook
`POST /api/v1/payments/webhook` *(Public)*
- **Headers**: `x-webhook-signature: <hmac_sha256>`
- **Body**: Razorpay Webhook Payload

---

## 6. Real-Time Tracking WebSocket (`/tracking`)

Connect to namespace: `ws://localhost:3000/tracking`

### Client -> Server Events
- **`join_order`**: `{ "orderId": "<uuid>" }` — Subscribes to room updates for this order.
- **`leave_order`**: `{ "orderId": "<uuid>" }` — Unsubscribes from room updates.
- **`partner_location_update`**:
  ```json
  {
    "orderId": "<uuid>",
    "partnerId": "<uuid>",
    "latitude": 28.4800,
    "longitude": 77.0700,
    "speed": 24.5,
    "heading": 180.0
  }
  ```

### Server -> Client Events
- **`location_updated`**: Broadcast to all room subscribers:
  ```json
  {
    "orderId": "<uuid>",
    "latitude": 28.4800,
    "longitude": 77.0700,
    "speed": 24.5,
    "heading": 180.0,
    "timestamp": 1732684800000
  }
  ```
