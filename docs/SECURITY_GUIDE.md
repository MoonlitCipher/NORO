# NORO — Security & Hardening Guide

## 1. Security Architecture
The NORO platform applies defense-in-depth across transport headers, authentication, role-based access control, cryptographic payment verification, rate limiting, and audit trails.

---

## 2. Authentication & Session Security

### Dual-Token & OTP Architecture
- **Access Tokens**: Short-lived JWTs (`JWT_EXPIRATION`, signed with `JWT_SECRET`), carried in `Authorization: Bearer <token>` headers.
- **Refresh Tokens**: Long-lived tokens (`JWT_REFRESH_EXPIRATION`), stored as SHA-256 hashes (`RefreshToken.tokenHash`) in PostgreSQL with single-use rotation and database revocation on logout, password change, or password reset.
- **Self-Service Password Reset**: `POST /api/v1/auth/forgot-password` generates a 6-digit CSPRNG OTP stored as a SHA-256 hash (`VerificationCode`) with a 10-minute expiry (`devOtp` suppressed when `NODE_ENV=production`). Completing `POST /api/v1/auth/reset-password` revokes all active refresh tokens.
- **Secret Validation**: In `NODE_ENV=production`, `getSecuritySecret()` rejects missing, short (`< 16` chars), or placeholder JWT/webhook secrets at startup.

### Password Storage
All passwords are hashed with `bcrypt` using 12 salt rounds before persisting to PostgreSQL. Plaintext credentials never enter logs or API responses.

---

## 3. Role-Based Access Control (RBAC)
Global `JwtAuthGuard` and endpoint `RolesGuard` verify permissions using Prisma `Role` values:

| Role | Permissions |
| :--- | :--- |
| **`CUSTOMER`** | Create orders, calculate fare quotes, view/cancel own orders, live-track own deliveries, submit delivery reviews, manage own profile & addresses. |
| **`PARTNER`** | Manage online availability, view direct dispatch offers and open queue, accept/reject deliveries, broadcast GPS updates, update delivery milestones, submit KYC/bank details, view own earnings & request settlements. |
| **`OPERATIONS`** | View dashboard and live fleet map, manually dispatch orders, manage support tickets, review partner KYC submissions and vehicles. |
| **`ADMIN`** | Complete platform access: manage user statuses, view audit logs and reports, update pricing rules, issue payment refunds, process partner settlements. |

---

## 4. Financial & Cryptographic Integrity

### Constant-Time Signature Verification
Razorpay checkout callbacks and webhook payloads are verified using HMAC-SHA256 digests and `crypto.timingSafeEqual` against the raw request body (or payment signature payload) before confirming paid orders.

### Idempotent Payment Processing
Payment intent creation enforces an optional `idempotencyKey`, and verified webhooks check transaction records before updating payment and order state.

---

## 5. Transport & Perimeter Hardening
- **Security Headers Middleware**: `securityHeadersMiddleware` disables `x-powered-by` and sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, CSP, and `Strict-Transport-Security` (in production).
- **CORS Protection**: Enforced across both HTTP and Socket.IO (`/tracking`) via `getAllowedOrigins()` and `isOriginAllowed()`, permitting `CORS_ORIGINS`, `FRONTEND_URL`, and Capacitor origins (`capacitor://localhost`, `ionic://localhost`, `http://localhost`, `https://localhost`).
- **Rate Limiting**: `RateLimitGuard` uses Redis-backed counters (with in-memory sliding-window fallback) on `/auth/login`, `/auth/register`, `/auth/register/partner`, `/auth/forgot-password`, `/auth/reset-password`, and `/payments/verify`.
- **Input Validation**: Global `ValidationPipe` enforces `whitelist: true`, `forbidNonWhitelisted: true`, and `transform: true`.
- **Upload Restrictions**: `UploadsController` enforces in-memory buffering (`5 MB` limit) and strict MIME allowlists (`JPEG`, `PNG`, `WEBP`, `PDF`) and category validation (`kyc`, `pod`, `general`).
- **Audit Logging**: Authentication, KYC reviews, manual dispatch assignments, pricing edits, and payment actions log records to `AuditLog`.
