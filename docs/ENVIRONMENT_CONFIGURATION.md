# NORO — Environment Configuration Guide

**Project:** NORO (MoonlitCipher)  
**Security Level:** Critical — Strictly Forbid Committing Real Secret Values

---

## 1. Environment Variable Reference

### Backend (`pdms-backend/.env`)

| Variable | Required | Type | Example / Default | Description |
|---|---|---|---|---|
| `PORT` | Yes | Number | `3000` | Port on which the NestJS server listens |
| `NODE_ENV` | Yes | String | `development` / `production` | Runtime mode controlling validation, logging, and CORS |
| `API_PREFIX` | Yes | String | `/api/v1` | Global URI path prefix for REST endpoints |
| `FRONTEND_URL` | Yes | String | `http://localhost:5173` | Allowed CORS origin for browser client |
| `DATABASE_URL` | Yes | String | `postgresql://nextus:nextus_secret@localhost:5432/nextus_pdms?schema=public` | PostgreSQL connection string |
| `JWT_SECRET` | Yes | String | `[min 32 characters]` | Symmetric secret key for signing short-lived access tokens (1h) |
| `JWT_REFRESH_SECRET` | Yes | String | `[min 32 characters]` | Symmetric secret key for signing long-lived refresh tokens (7d) |
| `JWT_EXPIRATION` | No | String | `3600s` | Token validity duration |
| `JWT_REFRESH_EXPIRATION` | No | String | `604800s` | Refresh token validity duration |
| `RAZORPAY_KEY_ID` | Optional | String | `rzp_test_...` | Razorpay public key ID for payment initiation |
| `RAZORPAY_KEY_SECRET` | Optional | String | `[secret]` | Razorpay private secret for HMAC-SHA256 signature verification |
| `PAYMENT_WEBHOOK_SECRET` | Yes | String | `whsec_...` | Webhook verification secret for Razorpay callbacks |
| `GOOGLE_MAPS_SERVER_API_KEY` | Optional | String | `AIzaSy...` | Server-side key restricted by IP for Routes and Distance Matrix API |
| `DEFAULT_ADMIN_EMAIL` | Yes | String | `admin@noro.com` | Seed admin account email |
| `DEFAULT_ADMIN_PASSWORD` | Yes | String | `Admin@123456` | Seed admin account initial password |

---

### Frontend (`pdms-frontend/.env`)

| Variable | Required | Type | Example / Default | Description |
|---|---|---|---|---|
| `VITE_APP_NAME` | No | String | `NORO` | Application brand name displayed in header/title |
| `VITE_API_BASE_URL` | Yes | String | `http://localhost:3000/api/v1` | Base REST endpoint for API client requests |
| `VITE_WS_URL` | No | String | `http://localhost:3000` | Socket.IO server URL for `/tracking` connection |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | String | `AIzaSy...` | Browser-restricted Google Maps API key (Maps JS & Places) |
| `VITE_RAZORPAY_KEY_ID` | Optional | String | `rzp_test_...` | Razorpay public key ID for client-side checkout modal |

---

## 2. Environment Differentiation

```
[Development]
  ├── Database: Local PostgreSQL 16 (port 5432)
  ├── Razorpay: Test Mode (rzp_test_*)
  ├── Google Maps: Dev Restricted Key
  └── Real-time: Localhost WebSocket gateway

[Staging]
  ├── Database: Managed PostgreSQL 16
  ├── Razorpay: Test Mode
  ├── Google Maps: Staging Origin Restricted Key
  └── Real-time: Secure WSS (wss://staging-api.noro.delivery)

[Production]
  ├── Database: High-Availability Persistent Managed PostgreSQL 16
  ├── Razorpay: Live Merchant Account (rzp_live_*)
  ├── Google Maps: Production Domain Restricted Key (https://noro.delivery/*)
  └── Real-time: Clustered Socket.IO with Redis Adapter
```
