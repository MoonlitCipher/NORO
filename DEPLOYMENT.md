# NORO PDMS - Production Deployment Guide

Deploy NORO PDMS to production using **Supabase** (database), **Render** (backend), **Vercel** (frontend), and custom domain **norodelivers.in**.

## Architecture Overview

| Service | Platform | Purpose | URL |
|---------|----------|---------|-----|
| Database | Supabase | PostgreSQL + Redis | `db.YOUR_PROJECT.supabase.co` |
| Backend API | Render | NestJS API (Docker) | `https://api.norodelivers.in` |
| Frontend | Vercel | React + Vite SPA | `https://norodelivers.in` |
| Domain | Your registrar | DNS management | `norodelivers.in` |

---

## Phase 1: Supabase Database Setup

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Project name: `noro-pdms`
3. Region: Choose closest to your users (e.g., `us-east-1`)
4. Set a strong database password

### 2. Get Connection String

In Supabase Dashboard:
- Go to **Settings > Database**
- Copy the **Connection string > URI**
- Format: `postgresql://postgres:PASSWORD@db.PROJECT.supabase.co:5432/postgres?schema=public`

### 3. Run Migrations

```bash
# Install Prisma CLI
npm install -g prisma

# Connect to Supabase and run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# Seed initial data (optional)
npm run prisma:seed
```

---

## Phase 2: Redis Setup (Cache)

### Option A: Upstash Redis (Recommended for serverless)

1. Go to [upstash.com](https://upstash.com)
2. Create a new Redis database
3. Copy the endpoint URL and password

### Option B: Render Redis Addon

If deploying backend on Render, add Redis as an addon in the Render dashboard.

---

## Phase 3: Render Backend Deployment

### 1. Connect Repository

1. Go to [render.com](https://render.com)
2. Click **New > Web Service**
3. Connect your GitHub repository
4. Select the `pdms-backend` directory as root

### 2. Configure Service

**Runtime:** Docker  
**Region:** Oregon (or closest to your users)  
**Plan:** Starter or higher  
**Dockerfile:** `./Dockerfile`

### 3. Environment Variables

Add these in the Render dashboard (**Environment** tab):

| Variable | Value | Required |
|----------|-------|----------|
| `NODE_ENV` | `production` | Yes |
| `PORT` | `3000` | Yes |
| `API_PREFIX` | `/api/v1` | Yes |
| `DATABASE_URL` | Supabase connection URI | Yes |
| `REDIS_HOST` | Upstash/Render Redis host | Yes |
| `REDIS_PORT` | `6379` | Yes |
| `REDIS_PASSWORD` | Redis password | Yes |
| `JWT_SECRET` | `openssl rand -hex 64` | Yes |
| `JWT_REFRESH_SECRET` | `openssl rand -hex 64` | Yes |
| `PAYMENT_WEBHOOK_SECRET` | `openssl rand -hex 32` | Yes |
| `FRONTEND_URL` | `https://norodelivers.in` | Yes |
| `CORS_ORIGINS` | `https://norodelivers.in,https://www.norodelivers.in` | Yes |
| `STORAGE_PUBLIC_BASE_URL` | `https://api.norodelivers.in` | Yes |
| `DEFAULT_ADMIN_EMAIL` | `admin@norodelivers.in` | Yes |
| `DEFAULT_ADMIN_PASSWORD` | Strong password | Yes |
| `GEOAPIFY_API_KEY` | From geoapify.com | No |
| `GOOGLE_MAPS_SERVER_API_KEY` | From Google Cloud Console | No |

### 4. Run Migrations on Render

After first deploy, run migrations via Render Shell:

```bash
npx prisma migrate deploy
npx prisma generate
```

Or add as a **Pre-Deploy Command** in Render dashboard:
```
npx prisma generate && npx prisma migrate deploy
```

### 5. Get Backend URL

Render assigns: `https://pdms-backend.onrender.com`

Add custom domain in Render dashboard:
- Domain: `api.norodelivers.in`

---

## Phase 4: Vercel Frontend Deployment

### 1. Connect Repository

1. Go to [vercel.com](https://vercel.com)
2. Click **Add New > Project**
3. Import your GitHub repository
4. Set root directory to `pdms-frontend`

### 2. Configure Build Settings

| Setting | Value |
|---------|-------|
| Framework Preset | Vite |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Install Command | `npm install` |

### 3. Environment Variables

| Variable | Value |
|----------|-------|
| `VITE_API_BASE_URL` | `https://api.norodelivers.in/api/v1` |
| `VITE_APP_NAME` | `NORO PDMS` |
| `VITE_WS_URL` | `wss://api.norodelivers.in` |
| `VITE_BASE_PATH` | `/` |

### 4. Deploy

Click **Deploy**. Vercel will assign a URL like `norodelivers-frontend.vercel.app`.

Add custom domain in Vercel dashboard:
- Domain: `norodelivers.in`
- Also add: `www.norodelivers.in`, `app.norodelivers.in`

---

## Phase 5: DNS Configuration (norodelivers.in)

Configure DNS at your domain registrar (GoDaddy, Namecheap, Cloudflare, etc.):

### A Records (Frontend - Vercel)

| Type | Name | Value | TTL |
|------|------|-------|-----|
| A | `@` | `76.76.21.21` | Automatic |
| A | `www` | `76.76.21.21` | Automatic |

> Vercel's A record IP: `76.76.21.21` (check your Vercel dashboard for exact IP)

### CNAME Records (Backend - Render)

| Type | Name | Value | TTL |
|------|------|-------|-----|
| CNAME | `api` | `pdms-backend.onrender.com` | Automatic |

### Alternative: Cloudflare (Recommended)

If using Cloudflare:
1. Add `norodelivers.in` to Cloudflare
2. Add A record `@` → Vercel IP (proxy: ON)
3. Add CNAME `api` → `pdms-backend.onrender.com` (proxy: ON)
4. Update nameservers at your registrar to Cloudflare's

---

## Phase 6: Post-Deployment Checklist

### Backend Verification

```bash
# Health check
curl https://api.norodelivers.in/api/v1/health

# Should return: {"success":true,"data":{"status":"ok","checks":{"database":"up"}}}
```

### Frontend Verification

```bash
curl https://norodelivers.in
```

### SSL/HTTPS

- Render: Automatic SSL via Let's Encrypt
- Vercel: Automatic SSL via Let's Encrypt
- Ensure all URLs use `https://`

---

## Phase 7: Environment Variables Summary

### Render (Backend)

```env
NODE_ENV=production
PORT=3000
API_PREFIX=/api/v1
DATABASE_URL=postgresql://postgres:PASS@db.PROJECT.supabase.co:5432/postgres?schema=public
REDIS_HOST=redis-host.upstash.io
REDIS_PORT=6379
REDIS_PASSWORD=REDIS_PASSWORD
JWT_SECRET=64_char_random_hex
JWT_REFRESH_SECRET=64_char_random_hex
JWT_EXPIRATION=15m
JWT_REFRESH_EXPIRATION=7d
PAYMENT_WEBHOOK_SECRET=whsec_32_char_min_secret
FRONTEND_URL=https://norodelivers.in
CORS_ORIGINS=https://norodelivers.in,https://www.norodelivers.in
STORAGE_PUBLIC_BASE_URL=https://api.norodelivers.in
DEFAULT_ADMIN_EMAIL=admin@norodelivers.in
DEFAULT_ADMIN_PASSWORD=StrongPassword123!
GEOAPIFY_API_KEY=your_key
GOOGLE_MAPS_SERVER_API_KEY=your_key
```

### Vercel (Frontend)

```env
VITE_API_BASE_URL=https://api.norodelivers.in/api/v1
VITE_APP_NAME=NORO PDMS
VITE_WS_URL=wss://api.norodelivers.in
VITE_BASE_PATH=/
```

---

## Security Checklist

- [ ] `JWT_SECRET` and `JWT_REFRESH_SECRET` are 64+ random chars
- [ ] `PAYMENT_WEBHOOK_SECRET` is 32+ random chars
- [ ] `DEFAULT_ADMIN_PASSWORD` changed from default
- [ ] `NODE_ENV=production`
- [ ] All secrets stored in platform secret managers (not in code)
- [ ] CORS origins limited to production domains
- [ ] Database not exposed to public internet (Supabase handles this)
- [ ] Rate limiting enabled on auth endpoints

---

## Troubleshooting

### Backend won't start
- Check Render logs: `docker logs` or Render dashboard logs
- Verify `DATABASE_URL` is correct and Supabase allows connections
- Run `npx prisma migrate deploy` manually in Render shell

### Frontend can't reach API
- Verify `VITE_API_BASE_URL` points to `https://api.norodelivers.in`
- Check CORS_ORIGINS includes your frontend domain
- Ensure backend health endpoint returns 200

### Domain not resolving
- Wait for DNS propagation (up to 48 hours)
- Use `dig api.norodelivers.in` to verify DNS
- Check SSL certificates are active on both platforms

---

## Support

- [Render Docs](https://render.com/docs)
- [Vercel Docs](https://vercel.com/docs)
- [Supabase Docs](https://supabase.com/docs)
- [Upstash Redis Docs](https://upstash.com/docs)
