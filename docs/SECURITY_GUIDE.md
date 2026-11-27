# NORO — Security & Hardening Guide

## 1. Security Architecture
The NORO platform is built with defense-in-depth principles across transport, authentication, authorization, cryptographic operations, and auditing.

---

## 2. Authentication & Session Security

### Dual-Token Architecture
- **Access Tokens**: Short-lived (15 minutes), signed with `JWT_SECRET`, carried in `Authorization: Bearer <token>` headers.
- **Refresh Tokens**: Long-lived (7 days), stored hashed (`bcrypt`) in the database, with automatic single-use rotation and revocation upon logout or token compromise.

### Password Storage
All passwords are encrypted with `bcrypt` using 12 salt rounds before persisting to PostgreSQL. Plaintext passwords never enter logs or error traces.

---

## 3. Role-Based Access Control (RBAC)
Role guards verify permissions per endpoint:

| Role | Permissions |
| :--- | :--- |
| **`CUSTOMER`** | Create deliveries, calculate quotes, view own orders, live track own deliveries, manage own profile & addresses. |
| **`DELIVERY_PARTNER`** | View dispatched pool, accept/reject deliveries, update GPS position, update order milestone statuses, view own earnings. |
| **`OPERATIONS`** | View real-time dispatch map, manually assign drivers, manage support tickets, review partner KYC submissions. |
| **`ADMIN`** | Complete system access: manage users, view financial audit logs, edit pricing rules, issue refunds, view platform analytics. |

---

## 4. Financial & Cryptographic Integrity

### Constant-Time Signature Verification
To defend against side-channel timing attacks, all Razorpay payment signatures and webhook signatures are validated using constant-time comparison:
```typescript
import * as crypto from 'crypto';

const expectedSignature = crypto
  .createHmac('sha256', secret)
  .update(`${orderId}|${paymentId}`)
  .digest('hex');

const isMatch = crypto.timingSafeEqual(
  Buffer.from(signature, 'utf8'),
  Buffer.from(expectedSignature, 'utf8')
);
```

### Idempotent Payment Processing
Every payment transaction enforces an `idempotencyKey`. Duplicate webhook deliveries or user double-clicks safely return the existing payment record without duplicate debit or credit.

---

## 5. Transport & Perimeter Hardening
- **Helmet**: Secures HTTP response headers (CSP, HSTS, X-Content-Type-Options, X-Frame-Options).
- **CORS Protection**: Restricted to explicitly whitelisted frontend domains.
- **Rate Limiting**: Configured via `@nestjs/throttler` to prevent brute force attacks on `/auth/login`, `/auth/register`, and `/payments/verify`.
- **Input Validation**: Global `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true` to prevent mass-assignment attacks.
- **Audit Logging**: All administrative, dispatch, and financial actions log immutable records to the `AuditLog` table.
