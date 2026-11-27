# NORO — Deployment & Operations Guide

## 1. Overview
This guide provides complete instructions for building, containerizing, configuring, and deploying NORO across staging and production environments.

---

## 2. Docker Containerization

### Backend Container (`pdms-backend/Dockerfile`)
The backend uses a multi-stage Docker build with Node.js 20 Alpine:
```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci
COPY . .
RUN npx prisma generate
RUN npm run build

# Stage 2: Runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci --omit=dev
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
EXPOSE 3000
CMD ["node", "dist/src/main.js"]
```

### Frontend Container (`pdms-frontend/Dockerfile`)
The frontend is compiled into static assets and served via Nginx:
```dockerfile
# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: Production Web Server
FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

---

## 3. Production Docker Compose Setup

Run the full platform stack locally or on a VPS:
```bash
docker compose -f docker-compose.prod.yml up -d
```

Included services:
- **`db`**: PostgreSQL 16 Alpine with persistent volume.
- **`redis`**: Redis 7 Alpine for rate limiting and cache.
- **`backend`**: NestJS 10 API with Prisma migrations.
- **`frontend`**: React 19 / Vite 8 compiled web SPA.

---

## 4. Staging & Production Deployment Procedures

### Pre-Deployment Checklist
1. Verify CI checks pass on GitHub Actions:
   - Backend unit and E2E tests (`ci-backend.yml`).
   - Frontend linting and production build (`ci-frontend.yml`).
   - Security audit scan (`security-scan.yml`).
2. Confirm secrets are configured in repository / deployment server:
   - `DATABASE_URL`
   - `JWT_SECRET` / `JWT_REFRESH_SECRET`
   - `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` / `RAZORPAY_WEBHOOK_SECRET`
   - `GOOGLE_MAPS_API_KEY`
   - `CORS_ORIGIN`

### Zero-Downtime Migration Execution
Always run database migrations prior to switching traffic:
```bash
cd /mnt/d/NORO/pdms-backend
npx prisma migrate deploy
```

### Rollback Runbook
If an incident or regression occurs post-deployment:
1. Revert container image tags to the previous stable release commit.
2. In case of database rollback:
   - Inspect the failed migration in `prisma/migrations/`.
   - Apply compensation SQL migration script using `npx prisma db execute`.
3. Clear application caches in Redis.
4. Verify `/api/v1/health` responds with HTTP 200.
