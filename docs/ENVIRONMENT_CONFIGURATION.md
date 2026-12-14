# NORO — Environment Configuration Guide

**Project:** NORO (MoonlitCipher)  
**Security Level:** Strictly forbid committing real secret values to version control

---

## 1. Environment Variable Reference

### Backend (`pdms-backend/.env`)

| Variable | Required | Type | Example / Default | Description |
|---|---|---|---|---|
| `PORT` | Yes | Number | `3000` | Port on which the NestJS server listens |
| `NODE_ENV` | Yes | String | `development` / `production` | Controls strict secret checking, CORS, headers, and `devOtp` visibility |
| `API_PREFIX` | Yes | String | `/api/v1` | Global URI prefix for REST endpoints |
| `FRONTEND_URL` | No | String | `http://localhost:5173` | Primary web client origin added to CORS allowlist |
| `CORS_ORIGINS` | Yes (Prod) | String | `http://localhost:5173,https://app.example.com` | Comma-separated browser origins allowed by CORS and WebSockets |
| `DATABASE_URL` | Yes | String | `postgresql://nextus:nextus_secret@localhost:5432/nextus_pdms?schema=public` | PostgreSQL connection string |
| `REDIS_HOST` | No | String | `localhost` | Redis server hostname for rate limiting and BullMQ queues |
| `REDIS_PORT` | No | Number | `6379` | Redis server port |
| `REDIS_PASSWORD` | No | String | *(empty)* | Redis authentication password when enabled |
| `JWT_SECRET` | Yes | String | `[min 16 characters, non-placeholder]` | Symmetric secret key for signing access tokens |
| `JWT_REFRESH_SECRET` | Yes | String | `[min 16 characters, non-placeholder]` | Symmetric secret key for signing refresh tokens |
| `JWT_EXPIRATION` | No | String | `3600s` | Access token TTL |
| `JWT_REFRESH_EXPIRATION` | No | String | `604800s` | Refresh token TTL |
| `UPLOAD_DIR` | No | String | `./uploads` | Persistent local directory for uploaded KYC/POD assets |
| `STORAGE_DRIVER` | No | String | `local` (`local` \| `remote`) | Upload storage backend driver |
| `STORAGE_WEBHOOK_URL` | When `remote` | URL | `https://storage.internal/upload` | Remote object-storage bridge webhook endpoint |
| `STORAGE_WEBHOOK_SECRET` | No | String | `[secret]` | Bearer token sent to `STORAGE_WEBHOOK_URL` |
| `STORAGE_PUBLIC_BASE_URL` | No | URL | `https://cdn.example.com` | Fallback base URL for remotely uploaded assets |
| `OTP_WEBHOOK_URL` | Optional | URL | `https://sms.internal/otp` | Webhook invoked with password-reset OTP payloads |
| `RAZORPAY_KEY_ID` | Optional | String | `rzp_test_...` | Razorpay public key ID |
| `RAZORPAY_KEY_SECRET` | Optional | String | `[secret]` | Razorpay secret for HMAC-SHA256 verification |
| `PAYMENT_WEBHOOK_SECRET` | Yes (Prod) | String | `whsec_...` | Webhook HMAC verification secret |
| `GOOGLE_MAPS_SERVER_API_KEY` | Optional | String | `AIzaSy...` | Server key for Google Maps Distance Matrix (Haversine fallback otherwise) |
| `DEFAULT_ADMIN_EMAIL` | Seed only | String | `admin@noro.com` | Seed admin email |
| `DEFAULT_ADMIN_PASSWORD` | Seed only | String | `Admin@123456` | Seed admin initial password |

---

### Frontend Build Variables (`pdms-frontend/.env` or Docker `ARG`)

| Variable | Required | Type | Example / Default | Description |
|---|---|---|---|---|
| `VITE_APP_NAME` | No | String | `NORO` | Application display name |
| `VITE_API_BASE_URL` | Yes | String | `http://localhost:3000/api/v1` (or `/api/v1` behind Nginx) | Base REST API URL |
| `VITE_WS_URL` | No | String | `http://localhost:3000` (leave empty behind Nginx) | Base Socket.IO origin (app appends `/tracking` namespace) |
| `VITE_BASE_PATH` | No | String | `/` | Vite `base` path (e.g. `/NORO/` for GitHub Pages project sites) |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | String | `AIzaSy...` | Browser key for Google Maps JS & Places autocomplete |
| `VITE_RAZORPAY_KEY_ID` | Optional | String | `rzp_test_...` | Razorpay public key for client checkout |

---

## 2. Environment Differentiation

```
[Development]
  ├── Database: Local PostgreSQL 16 (port 5432)
  ├── Redis: Local Redis 7 (optional fallback to memory rate limit)
  ├── Storage: Local ./uploads disk
  └── OTP Reset: Returns devOtp in /auth/forgot-password outside production

[Staging / Production Docker Compose]
  ├── Database: postgres service with persistent pgdata_prod volume
  ├── Redis: redis service with appendonly persistence
  ├── Storage: uploads_data volume (/app/uploads) or STORAGE_DRIVER=remote
  ├── Frontend: nginx:1.27-alpine proxying /api/, /uploads/, /socket.io/ -> backend:3000
  └── Security: Strict secret validation, CORS_ORIGINS allowlist, HSTS, rate limiting
```
