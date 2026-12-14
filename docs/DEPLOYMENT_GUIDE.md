# NORO — Deployment & Operations Guide

## 1. Overview
This guide describes containerization, production Compose orchestration, GitHub Actions CI/CD workflows, and database migration procedures for NORO.

---

## 2. Docker Containerization

### Backend Container (`pdms-backend/Dockerfile`)
- Multi-stage build using `node:22-alpine`.
- **Builder stage**: Installs dependencies with `npm ci`, generates the Prisma client (`npx prisma generate`), and builds NestJS (`npm run build` -> `dist/src/main.js`).
- **Runner stage**: Installs `openssl`, production dependencies (`npm ci --omit=dev`), and matching `prisma` CLI; prepares `/app/uploads` writable by the non-root `node` user; runs health checks against `http://127.0.0.1:3000/api/v1/health`.

### Frontend Container (`pdms-frontend/Dockerfile`)
- Multi-stage build using `node:22-alpine` (`npm ci` + `npm run build` with `VITE_*` build arguments).
- **Runner stage**: Serves the compiled static bundle via `nginx:1.27-alpine` using `pdms-frontend/nginx.conf`.
- `nginx.conf` provides:
  - SPA history fallback (`try_files $uri $uri/ /index.html;`)
  - Reverse proxy rules for `/api/`, `/uploads/`, and WebSocket upgrades on `/socket.io/` to `http://backend:3000`
  - `/healthz` readiness probe endpoint

---

## 3. Production Docker Compose Setup

Start the production stack (requires `.env` containing `POSTGRES_PASSWORD`, `JWT_SECRET`, and `JWT_REFRESH_SECRET`):
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

Services defined in `docker-compose.prod.yml`:
- **`postgres`**: PostgreSQL 16 Alpine (`pgdata_prod` volume + `pg_isready` health check).
- **`redis`**: Redis 7 Alpine (`redis_prod` volume + optional `REDIS_PASSWORD`).
- **`backend`**: NestJS API container running `prisma migrate deploy && node dist/src/main.js`, persisting local uploads to `uploads_data` (`/app/uploads`).
- **`frontend`**: Nginx container serving the React 19 / Vite 8 bundle and proxying API/WebSocket traffic.

---

## 4. CI/CD Workflows (`.github/workflows/`)
- **`ci-backend.yml`**: Node 22, Prisma validate/generate/migrate against Postgres 16, `tsc --noEmit`, Jest unit tests, E2E tests, `nest build`, and Docker image build verification.
- **`ci-frontend.yml`**: Node 22, strict ESLint (`npm run lint`), Vitest (`npm test`), Vite build, and Docker image build verification.
- **`security-scan.yml`**: Strict production vulnerability gate (`npm audit --omit=dev --audit-level=high`) plus informational full dependency advisories.
- **`deploy-pages.yml`**: Builds the frontend with `VITE_BASE_PATH` and generates `dist/404.html` for GitHub Pages SPA routing.
- **`cd-staging.yml` / `cd-production.yml`**: Builds and pushes backend and frontend images to GitHub Container Registry (`ghcr.io`), conditionally runs SSH `docker compose` rollout / deploy webhook when configured, verifies health endpoints, and creates GitHub Releases on version tags (`v*.*.*`).

---

## 5. Pre-Deployment Checklist & Migrations
1. Verify all CI checks pass (`ci-backend.yml`, `ci-frontend.yml`, `security-scan.yml`).
2. Configure production environment variables (`DATABASE_URL`, strong `JWT_SECRET` & `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, `RAZORPAY_*`, `GOOGLE_MAPS_SERVER_API_KEY`, `OTP_WEBHOOK_URL`, and `STORAGE_DRIVER=remote` or persistent `UPLOAD_DIR`).
3. Apply Prisma schema migrations before routing live traffic:
   ```bash
   cd pdms-backend
   npx prisma migrate deploy
   ```
4. Verify `/api/v1/health` returns `200 OK` (`database: "up"`).

### Rollback Runbook
1. Pin and pull the previous verified GHCR image tags (`backend` and `frontend`) and run `docker compose -f docker-compose.prod.yml up -d`.
2. If a database schema change must be reversed, apply a forward compensation SQL script using `npx prisma db execute` after inspecting `prisma/migrations/`.
3. Re-verify `/api/v1/health` and core login/order flows.
