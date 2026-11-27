# NORO — Database Architecture & Data Dictionary

## 1. Overview
The NORO Parcel Delivery Management System utilizes **PostgreSQL 16** managed via **Prisma ORM**. All monetary values are strictly represented as **integer paise** (1 INR = 100 paise) to prevent floating-point rounding inaccuracies.

---

## 2. Entity-Relationship Model

```mermaid
erDiagram
    User ||--o{ Order : places
    User ||--o| PartnerProfile : has
    User ||--o{ Address : saves
    User ||--o{ Notification : receives
    User ||--o{ AuditLog : acts

    PartnerProfile ||--o{ Vehicle : operates
    PartnerProfile ||--o{ Document : verifies
    PartnerProfile ||--o{ Order : delivers
    PartnerProfile ||--o{ TrackingPing : emits
    PartnerProfile ||--o{ SettlementRequest : requests

    Order ||--o{ Payment : receives
    Order ||--o{ DeliveryEvent : logs
    Order ||--o{ SupportTicket : relates
```

---

## 3. Core Tables & Schema Specifications

### `User`
Stores authenticated entities across all roles.
- `id` (UUID, Primary Key)
- `email` (VarChar, Unique, Indexed)
- `phone` (VarChar, Unique, Indexed)
- `passwordHash` (VarChar, Bcrypt salted hash)
- `role` (Enum: `CUSTOMER`, `DELIVERY_PARTNER`, `ADMIN`, `OPERATIONS`)
- `status` (Enum: `ACTIVE`, `SUSPENDED`, `PENDING_VERIFICATION`)
- `fullName` (VarChar)
- `refreshTokenHash` (VarChar, Nullable, rotated on use)
- `createdAt` / `updatedAt` (Timestamp)

### `PartnerProfile`
Extended attributes for verified delivery partners.
- `id` (UUID, Primary Key)
- `userId` (UUID, Unique Foreign Key -> User.id)
- `kycStatus` (Enum: `PENDING`, `VERIFIED`, `REJECTED`)
- `isAvailable` (Boolean, Indexed: `[isAvailable, currentLat, currentLng]`)
- `currentLat` / `currentLng` (Double Precision, Nullable)
- `lastLocationUpdate` (Timestamp, Nullable)
- `walletBalancePaise` (BigInt, Default 0)
- `rating` (Decimal 3,2, Default 5.0)
- `totalDeliveries` (Integer, Default 0)

### `Order`
Central delivery contract record.
- `id` (UUID, Primary Key)
- `trackingNumber` (VarChar, Unique, Indexed) — e.g. `NORO-20261127-XYZ`
- `customerId` (UUID, Foreign Key -> User.id)
- `partnerId` (UUID, Nullable, Foreign Key -> PartnerProfile.id)
- `status` (Enum: `PLACED`, `ASSIGNED`, `PICKUP_IN_PROGRESS`, `PICKED_UP`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELLED`)
- `pickupAddress` / `dropAddress` (Text)
- `pickupLat` / `pickupLng` (Double Precision)
- `dropLat` / `dropLng` (Double Precision)
- `distanceKm` (Decimal 8,2)
- `durationMins` (Integer)
- `fareTotalPaise` (Integer)
- `partnerPayoutPaise` (Integer)
- `packageType` (Enum: `DOCUMENT`, `PARCEL`, `ELECTRONICS`, `FOOD`, `FRAGILE`)
- `packageWeightKg` (Decimal 6,2)
- `paymentMethod` (Enum: `UPI`, `CARD`, `WALLET`, `CASH`)
- `paymentStatus` (Enum: `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`)
- `otp` (VarChar, 4-digit verification code)

### `Payment`
Payment ledger and Razorpay gateway tracking.
- `id` (UUID, Primary Key)
- `orderId` (UUID, Foreign Key -> Order.id)
- `amountPaise` (Integer)
- `currency` (VarChar, Default `INR`)
- `method` (Enum: `UPI`, `CARD`, `WALLET`, `CASH`)
- `status` (Enum: `PENDING`, `SUCCESS`, `FAILED`, `REFUNDED`)
- `provider` (VarChar: `RAZORPAY`, `CASH`)
- `providerTxnId` (VarChar, Nullable, Indexed) — Razorpay Payment ID or Gateway Order ID
- `signature` (VarChar, Nullable) — Razorpay HMAC-SHA256 signature
- `idempotencyKey` (VarChar, Unique, Indexed)
- `paidAt` (Timestamp, Nullable)

### `DeliveryEvent`
Immutable timeline audit of all order transitions.
- `id` (UUID, Primary Key)
- `orderId` (UUID, Foreign Key -> Order.id)
- `eventType` (Enum: `ORDER_CREATED`, `PAYMENT_RECEIVED`, `PARTNER_ASSIGNED`, `PICKED_UP`, `IN_TRANSIT`, `DELIVERED`, `CANCELLED`)
- `title` (VarChar)
- `description` (Text)
- `actorId` (UUID, Nullable)
- `createdAt` (Timestamp)

### `TrackingPing`
High-frequency GPS breadcrumbs for live tracking.
- `id` (UUID, Primary Key)
- `orderId` (UUID, Foreign Key -> Order.id, Indexed)
- `partnerId` (UUID, Foreign Key -> PartnerProfile.id)
- `latitude` / `longitude` (Double Precision)
- `speed` (Decimal, Nullable)
- `heading` (Decimal, Nullable)
- `accuracy` (Decimal, Nullable)
- `recordedAt` (Timestamp, Indexed)

---

## 4. Indexing & Optimization Strategy
1. **B-Tree Indexes**:
   - `Order.trackingNumber`: Fast public order lookup.
   - `User.email` & `User.phone`: O(1) authentication lookups.
   - `Payment.idempotencyKey`: Fast deduplication check.
   - `Payment.providerTxnId`: Gateway callback lookups.
2. **Composite Indexes**:
   - `PartnerProfile(isAvailable, currentLat, currentLng)`: Rapid proximity dispatch search.
   - `Order(customerId, status, createdAt)`: Customer order history pagination.
   - `TrackingPing(orderId, recordedAt DESC)`: Fast retrieval of latest driver position.

---

## 5. Data Integrity & Migration Invariants
- **No Float Money**: Absolute prohibition of floating-point numbers for financial fields.
- **Strict Foreign Keys**: Cascading deletes restricted to transient child records; financial and order records use `RESTRICT` to prevent orphan financial records.
- **Safe Migrations**: `npx prisma migrate deploy` executes forward migrations inside transaction blocks without dropping existing schemas.
