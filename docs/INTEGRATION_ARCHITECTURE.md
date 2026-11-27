# NORO — Integration Architecture

**Project:** NORO — Parcel Delivery Management System (PDMS)  
**Organization:** MoonlitCipher  

---

## 1. System Context & Overview

```mermaid
flowchart TB
    subgraph Clients["Client Layer"]
        CA["Customer Web / Android App"]
        PA["Partner Web / Android App"]
        AA["Admin & Operations Dashboard"]
    end

    subgraph Gateway["API & Real-Time Gateway"]
        NGX["Reverse Proxy / SSL"]
        REST["NestJS REST API (:3000/api/v1)"]
        WS["Socket.IO Gateway (:3000/tracking)"]
    end

    subgraph Core["Core Application Modules"]
        AUTH["Auth & RBAC"]
        ORD["Order State Machine"]
        DISP["Atomic Dispatch Engine"]
        PRICE["Pricing Engine"]
        PAY["Payment Engine"]
        TRK["Tracking Service"]
    end

    subgraph Data["Data & Cache Layer"]
        PG[("PostgreSQL 16 (Prisma)")]
        RD[("Redis 7 (Optional Cache/Queue)")]
    end

    subgraph External["External Services"]
        RZP["Razorpay Payment Gateway"]
        GMAP["Google Maps Platform"]
        FCM["Firebase Cloud Messaging"]
    end

    CA -->|HTTPS| REST
    PA -->|HTTPS| REST
    AA -->|HTTPS| REST

    CA <-->|WSS| WS
    PA <-->|WSS| WS
    AA <-->|WSS| WS

    REST --> AUTH & ORD & DISP & PRICE & PAY & TRK
    WS --> TRK

    ORD & DISP & PAY & TRK --> PG
    ORD & DISP --> RD

    PAY <-->|Orders & Webhooks| RZP
    CA & PA & PRICE -.->|Geocoding & Routes| GMAP
    REST -.->|Push Notifications| FCM
```

---

## 2. Google Maps Platform Integration

### 2.1 Scope & Boundaries
Google Maps is the finalized mapping and geolocation provider for NORO.
- **Client Side (Browser & Android):**
  - **Maps JavaScript API:** Renders interactive maps in `BookDelivery.jsx` and `TrackDelivery.jsx`.
  - **Places API (New):** Powers autocomplete address searches for pickup and destination inputs.
  - **Google Maps SDK for Android:** Native map rendering on Android devices via Capacitor.
- **Server Side (NestJS):**
  - Server validates coordinate bounds (latitude between -90 and 90, longitude between -180 and 180).
  - Authoritative distance calculation: Server uses configured routing distance (with Haversine fallback) to prevent client-side fare tampering.

### 2.2 Key Restriction Strategy
1. **Frontend Browser Key (`VITE_GOOGLE_MAPS_API_KEY`):** Restricted by HTTP referrer to authorized domains (`https://noro.delivery/*`, `http://localhost:5173/*`). Limited only to Maps JavaScript API and Places API.
2. **Android Key (`ANDROID_GOOGLE_MAPS_API_KEY`):** Restricted to package `com.moonlitcipher.noro` and SHA-1 certificate fingerprint.
3. **Server Key (`GOOGLE_MAPS_SERVER_API_KEY`):** Restricted by backend static IP address, enabling Distance Matrix and Routes API.

---

## 3. Razorpay Payment Gateway Integration

### 3.1 End-to-End Payment Sequence

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Customer
    participant Frontend as NORO Web / App
    participant Backend as NestJS API
    participant Razorpay as Razorpay Gateway
    participant DB as PostgreSQL

    Customer->>Frontend: Confirms booking with online payment
    Frontend->>Backend: POST /api/v1/orders (payload)
    Backend->>DB: Create Order (status: PLACED)
    Backend->>Razorpay: Create Gateway Order (amount, currency)
    Razorpay-->>Backend: Return gatewayOrderId (order_rzp_xxx)
    Backend->>DB: Create Payment (status: PENDING, providerTxnId)
    Backend-->>Frontend: Return Order + Gateway Checkout Info
    Frontend->>Customer: Open Razorpay Checkout modal
    Customer->>Razorpay: Submits payment (UPI / Card / Netbanking)
    Razorpay-->>Frontend: Returns payment_id & signature
    Frontend->>Backend: POST /api/v1/payments/verify (paymentId, providerTxnId, signature)
    Backend->>Backend: Verify HMAC-SHA256 signature
    alt Signature Valid
        Backend->>DB: Update Payment (status: SUCCESS)
        Backend->>DB: Create DeliveryEvent & Notification
        Backend-->>Frontend: Payment Verified Success
        Frontend->>Customer: Display Booking Confirmation
    else Signature Invalid
        Backend-->>Frontend: 400 Bad Request
    end

    opt Asynchronous Reconcile
        Razorpay->>Backend: POST /api/v1/payments/webhook (payment.captured)
        Backend->>Backend: Verify Webhook HMAC signature
        Backend->>DB: Idempotent status check & confirm
    end
```

---

## 4. Real-Time Tracking & GPS Dispatch Architecture

### 4.1 WebSocket Gateway Specifications
- **Namespace:** `/tracking`
- **Authentication:** JWT Bearer token validated during WebSocket connection handshake.
- **Room Strategy:**
  - `order:{orderId}`: Room containing the assigned delivery partner and the customer tracking the order.
  - `admin:fleet`: Room reserved for authenticated administrators and operations dispatchers.
- **Event Contracts:**
  - `join_order`: Subscribes client socket to `order:{orderId}`.
  - `update_location`: Delivery partner broadcasts `{ orderId, latitude, longitude, speed, heading }`.
  - `location_update`: Gateway emits updated coordinates to the room without page reloads.
  - `stale_location_warning`: Emitted if no GPS fix is received within 60 seconds of transit.
