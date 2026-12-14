# NORO — Implementation Tracker

**Project:** NORO (MoonlitCipher)  
**Status Key:**  
- `[x]` Completed & Verified in Repo  
- `[/]` Requires External Cloud / Store Setup Before Live Launch  
- `[ ]` Planned  

---

## Phase 0: Repository Audit & Baseline
- [x] Initial repository inspection and architectural mapping
- [x] Compilation and runtime execution of backend (NestJS 10) and frontend (React 19 / Vite 8)
- [x] PostgreSQL 16 schema and baseline migrations (`prisma/migrations/`)
- [x] Baseline audit documentation created (`docs/BASELINE_AUDIT.md`)

## Phase 1: Branding & Application Configuration
- [x] Brand name standardized to **NORO** across UI and public pages
- [x] Android application ID configured as `com.moonlitcipher.noro`
- [x] Swagger documentation title updated to `NORO PDMS API`

## Phase 2: Database Architecture & Integrity
- [x] Prisma models for users, verification codes, refresh tokens, partners, vehicles, documents, orders, tracking, reviews, payments, settlements, notifications, support, pricing rules, and audit logs
- [x] Monetary fields stored in integer paise across orders, payments, and settlements
- [x] Development seed script (`prisma/seed.ts`) aligned with `dotenv/config`

## Phase 3: Backend Development & Core Modules
- [x] Authentication & RBAC with refresh token rotation, password change, and OTP self-service password reset (`VerificationCode`)
- [x] Controlled order lifecycle transitions (`PLACED` -> `DELIVERED` / `CANCELLED`), COD settlement on delivery, and delivery reviews
- [x] Haversine proximity-based partner offer dispatch (`offerOrderToNearbyPartners`, `GET /dispatch/offers`) and atomic job claiming
- [x] BullMQ offer-expiry worker and Redis-backed sliding-window `RateLimitGuard` (with graceful local fallback)
- [x] File upload module (`UploadsModule`) supporting local persistent disk (`UPLOAD_DIR`) and remote webhook bridge (`STORAGE_DRIVER=remote`)
- [x] Health check endpoint (`GET /api/v1/health`) checking database and Redis connectivity

## Phase 4: Payment Gateway & Maps Integration
- [x] `RazorpayProvider` with constant-time HMAC-SHA256 verification and webhook idempotency
- [x] Client Razorpay Checkout loader (`Payment.jsx`) and interactive `GoogleMapPicker.jsx`
- [/] Live merchant Razorpay credentials & restricted Google Maps keys (supplied per deployment environment)

## Phase 5: Web Portals & Client Quality
- [x] Customer portal: booking stepper, fare estimate, live tracking, invoice, support tickets, delivery reviews, forgot-password reset
- [x] Partner portal: direct offer queue + open job pool, active delivery milestone controls, KYC document upload, bank details, earnings, history
- [x] Admin / Operations portal: dashboard analytics, live fleet tracking, customer & partner KYC verification, pricing rules, payments, settlements, support, reports
- [x] Route-based `React.lazy` code splitting across all portals in `App.jsx` and clean `0`-warning ESLint build

## Phase 6: Containerization & CI/CD Automation
- [x] Backend & frontend multi-stage Node 22 Dockerfiles with non-root backend runtime, Nginx reverse proxy (`pdms-frontend/nginx.conf`), and health checks
- [x] Production orchestration stack (`docker-compose.prod.yml`) with PostgreSQL, Redis, migrations, persistent uploads volume, and Nginx SPA proxy
- [x] CI and advisory workflows (`ci-backend.yml`, `ci-frontend.yml`, `ci-android.yml`, `security-scan.yml`)
- [x] GitHub Pages SPA routing (`VITE_BASE_PATH` + `404.html` fallback in `deploy-pages.yml`)
- [x] GHCR image build/push and conditional SSH/webhook CD pipelines (`cd-staging.yml`, `cd-production.yml`)

## Phase 7: Mobile Release Signing
- [x] Debug APK CI pipeline (`ci-android.yml` producing `noro-android-debug`)
- [/] Signed Play Store release workflow and upload keystore secrets (external release signing setup)

## Phase 8: Testing & Documentation Verification
- [x] Backend Jest unit suites passing (see latest verification run)
- [x] Frontend Vitest suite passing (`src/api/client.test.js`)
- [x] Core guides updated (`API_DOCUMENTATION.md`, `SECURITY_GUIDE.md`, `DEPLOYMENT_GUIDE.md`, `ENVIRONMENT_CONFIGURATION.md`, `IMPLEMENTATION_TRACKER.md`, `MOBILE.md`)
