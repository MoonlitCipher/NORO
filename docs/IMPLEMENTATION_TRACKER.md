# NORO — Implementation Tracker

**Project:** NORO (MoonlitCipher)  
**Status Key:**  
- `[x]` Completed & Verified  
- `[/]` In Progress  
- `[ ]` Planned  

---

## Phase 0: Repository Audit & Baseline
- [x] Initial repository inspection and architectural mapping
- [x] Compilation and runtime execution of backend (NestJS) and frontend (Vite)
- [x] Database cluster initialization (PostgreSQL 16) and baseline migration deployment
- [x] Test suite evaluation (unit and E2E)
- [x] Baseline audit documentation created (`docs/BASELINE_AUDIT.md`)

## Phase 1: Branding & Application Configuration
- [x] Brand name standardized to **NORO** throughout user-facing code and assets
- [x] Brand colors verified: Primary Red `#ed1c24`, Secondary Yellow `#ffd21f`, White `#ffffff`, Dark `#151515`
- [x] Android application ID updated to `com.moonlitcipher.noro`
- [x] Android app name updated to `NORO` in `strings.xml` and `capacitor.config.json`
- [x] Swagger documentation title updated to `NORO PDMS API`
- [x] Package descriptions and README metadata aligned with MoonlitCipher

## Phase 2: Database Architecture & Integrity
- [x] Verify 16 Prisma models, relationships, and composite constraints
- [x] Enforce monetary storage in integer paise across all financial tables
- [x] Maintain non-destructive database migrations
- [x] Verify development seed data with complete demo roles (Admin, Ops, Partner, Customer)

## Phase 3: Backend Development & Core Modules
- [x] Authentication & RBAC with refresh token rotation and database revocation
- [x] Controlled order lifecycle state transitions on server
- [x] Concurrency-safe atomic dispatch claiming using Prisma transactions
- [x] Server-authoritative distance and quotation pricing engine
- [x] Earnings calculation (80% partner share, 20% platform commission) and settlement flow
- [x] Audit trail logging for all sensitive partner and financial actions
- [x] In-app notifications module

## Phase 4: Payment Gateway Integration (Razorpay)
- [x] Create modular `IPaymentProvider` interface
- [x] Implement `RazorpayProvider` with order creation, signature verification, and refunds
- [x] Server-side constant-time HMAC-SHA256 signature verification (`crypto.timingSafeEqual`)
- [x] Webhook handling with signature check and event idempotency
- [x] Order status confirmation tied strictly to verified payment
- [x] Unit test coverage for payment service (`payments.service.spec.ts`)
- [x] Client-side Razorpay Checkout script loader and modal integration in `Payment.jsx`

## Phase 5: Google Maps Platform & Real-Time GPS Tracking
- [x] WebSocket `/tracking` namespace with authentication handshake
- [x] Order room subscription (`join_order`) and live broadcast (`partner_location_update`)
- [x] Partner assignment ownership authorization on coordinate broadcasts
- [x] Custom React hook `useTrackingSocket.js` with auto-reconnection and stale data warning
- [x] Unit test coverage for tracking service (`tracking.service.spec.ts`)
- [x] Reusable Google Maps JavaScript API component (`GoogleMapPicker.jsx`) with interactive pickup/destination pins
- [x] Distance calculation with Google Maps Distance Matrix API and Haversine fallback

## Phase 6: Website Structure & User Portals
- [x] Customer portal: booking stepper, live tracking, order history, address book
- [x] Delivery partner portal: availability toggle, job offers with countdown, delivery actions, wallet
- [x] Admin portal: KPI dashboard, live fleet view, KYC verification modal, manual dispatch, audit logs
- [x] Complete public informational pages: `/about`, `/services`, `/how-it-works`, `/contact`, `/faq`, `/terms`, `/privacy` with shared navigation and footer

## Phase 7: Unified Android Application
- [x] Capacitor 8 Android configuration (`com.moonlitcipher.noro`)
- [x] Unified single-app architecture with role-based routing (Customer / Partner)
- [x] Android CI build pipeline in GitHub Actions (`ci-android.yml`)
- [x] Android location permission declarations (`ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`) and Google Maps key metadata

## Phase 8: CI/CD & Deployment Automation
- [x] Backend CI (`.github/workflows/ci-backend.yml`) with PostgreSQL service container
- [x] Frontend CI (`.github/workflows/ci-frontend.yml`)
- [x] Android CI (`.github/workflows/ci-android.yml`)
- [x] Security scan workflow (`.github/workflows/security-scan.yml`)
- [x] Staging CD workflow (`.github/workflows/cd-staging.yml`)
- [x] Production CD workflow with release tagging (`.github/workflows/cd-production.yml`)

## Phase 9: Testing, Quality Assurance & Documentation
- [x] Backend Jest unit tests: 5 suites, 10 tests passing
- [x] Backend Supertest E2E tests: 1 suite, 10 tests passing
- [x] Frontend Vitest tests: 1 suite, 3 tests passing
- [x] `docs/BASELINE_AUDIT.md`
- [x] `docs/IMPLEMENTATION_TRACKER.md`
- [x] `docs/INTEGRATION_ARCHITECTURE.md`
- [x] `docs/ENVIRONMENT_CONFIGURATION.md`
- [x] `docs/DATABASE_ARCHITECTURE.md`
- [x] `docs/DEPLOYMENT_GUIDE.md`
- [x] `docs/SECURITY_GUIDE.md`
- [x] `docs/ANDROID_BUILD_GUIDE.md`
- [x] `docs/API_DOCUMENTATION.md`
