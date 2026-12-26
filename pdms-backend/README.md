# NORO PDMS Backend

**NORO** — Parcel Delivery Management System Backend

A production-ready, scalable NestJS backend API for managing parcel delivery operations, built with TypeScript, Prisma, PostgreSQL, and Redis.

[![Node.js](https://img.shields.io/badge/Node.js-20+-green?logo=node.js)](https://nodejs.org/)
[![NestJS](https://img.shields.io/badge/NestJS-10-red?logo=nestjs)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-316192?logo=postgresql)](https://www.postgresql.org/)
[![License: UNLICENSED](https://img.shields.io/badge/License-UNLICENSED-lightgrey)](#)

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Running the Application](#running-the-application)
- [Testing](#testing)
- [Linting & Formatting](#linting--formatting)
- [Docker](#docker)
- [CI/CD](#cicd)
- [API Reference](#api-reference)
- [Project Structure](#project-structure)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

NORO PDMS Backend is a NestJS-based REST API designed to power a parcel delivery management system. It handles user authentication, role-based access control, order management, pricing quotes, dispatch assignments, partner onboarding, payment webhooks, audit logging, notifications, and administrative dashboards.

The application is built for maintainability, security, and observability, with a layered architecture separating controllers, services, DTOs, guards, and configuration.

---

## Features

### Authentication & Sessions
- Phone/email-based login with bcrypt password hashing
- JWT access and refresh token rotation
- Forgot password with 6-digit OTP verification
- Secure password reset with expiring verification codes
- Audit logging for login/logout events

### Role-Based Access Control
- Roles: `CUSTOMER`, `PARTNER`, `ADMIN`, `OPERATIONS`
- JWT authentication guard with role-based authorization
- Public and protected route decorators

### Orders & Deliveries
- Order creation, tracking, and status management
- Public order tracking endpoint
- Delivery event logging and timeline
- Delivery review and rating system

### Pricing & Quotations
- Dynamic fare calculation based on vehicle type, speed, weight, and distance
- Express and standard delivery speed tiers
- Base fare, per-km, and per-kg pricing rules

### Dispatch & Partners
- Partner registration with KYC status tracking
- Direct offer queue for delivery partners
- Partner availability and vehicle management
- Delivery assignment and earnings tracking

### Payments & Webhooks
- HMAC SHA-256 signed webhook verification
- Payment success/failure handling
- Notification triggers on payment events
- Secure secret management with minimum length enforcement

### Audit & Observability
- Immutable audit log with actor, action, entity, and metadata
- Health check endpoint for service and database status
- Rate limiting guards for sensitive endpoints
- Global exception filtering and response transformation

### Additional Modules
- Admin dashboard with order metrics
- Notifications and support ticket management
- File uploads with local storage driver
- Earnings and settlement tracking for partners

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Runtime | Node.js 20+ |
| Framework | NestJS 10 |
| Language | TypeScript 5 |
| ORM | Prisma 6 |
| Database | PostgreSQL |
| Cache & Queue | Redis |
| Authentication | JWT (access + refresh) |
| Password Hashing | bcrypt |
| Validation | class-validator, class-transformer |
| Testing | Jest, Supertest |
| Linting | ESLint, Prettier |
| Containerization | Docker |

---

## Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js** 20.x or higher
- **npm** 10.x or higher
- **PostgreSQL** 15+
- **Redis** 7+
- **Prisma CLI** (installed via `npm`)

---

## Quick Start

```bash
# Clone the repository
git clone <repository-url>
cd pdms-backend

# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate deploy

# Seed the database (optional)
npm run prisma:seed

# Copy environment variables
cp .env.example .env

# Start in development mode
npm run start:dev
```

The API will be available at `http://localhost:3000/api/v1`.

---

## Environment Configuration

Copy `.env.example` to `.env` and configure the following variables:

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PORT` | Application port | No | `3000` |
| `NODE_ENV` | Environment (`development`, `production`) | No | `development` |
| `API_PREFIX` | API route prefix | No | `/api/v1` |
| `DATABASE_URL` | PostgreSQL connection string | Yes | — |
| `REDIS_HOST` | Redis host | No | `localhost` |
| `REDIS_PORT` | Redis port | No | `6379` |
| `REDIS_PASSWORD` | Redis password | No | `` |
| `JWT_SECRET` | JWT access token secret (min 32 chars) | Yes | — |
| `JWT_REFRESH_SECRET` | JWT refresh token secret (min 32 chars) | Yes | — |
| `JWT_EXPIRATION` | Access token expiration | No | `3600s` |
| `JWT_REFRESH_EXPIRATION` | Refresh token expiration | No | `604800s` |
| `BCRYPT_SALT_ROUNDS` | bcrypt salt rounds | No | `10` |
| `PAYMENT_WEBHOOK_SECRET` | Payment webhook HMAC secret (min 32 chars) | Yes | — |
| `DEFAULT_ADMIN_EMAIL` | Default admin email | No | — |
| `DEFAULT_ADMIN_PASSWORD` | Default admin password | No | — |
| `FRONTEND_URL` | Frontend application URL | No | `http://localhost:5173` |
| `CORS_ORIGINS` | Allowed CORS origins | No | `http://localhost:5173` |
| `UPLOAD_DIR` | File upload directory | No | `./uploads` |
| `STORAGE_DRIVER` | Storage driver (`local`, `s3`, etc.) | No | `local` |
| `GEOAPIFY_API_KEY` | Geoapify Distance Matrix API key | No | — |
| `GOOGLE_MAPS_SERVER_API_KEY` | Google Maps server API key | No | — |

Generate secure secrets:

```bash
openssl rand -hex 32
```

---

## Database Setup

### Prisma Migrations

```bash
# Create a new migration
npx prisma migrate dev --name init

# Deploy migrations to production
npx prisma migrate deploy

# Reset the database (development only)
npx prisma migrate reset
```

### Prisma Studio

```bash
npx prisma studio
```

### Seeding

```bash
npm run prisma:seed
```

The seed script creates:
- Pricing rules for bike, car, and van deliveries
- Seeded customer, admin, and partner accounts
- Sample orders and delivery events

---

## Running the Application

### Development

```bash
# Watch mode with hot reload
npm run start:dev

# Debug mode
npm run start:debug
```

### Production

```bash
# Build the application
npm run build

# Start production server
npm run start:prod
```

### Available Scripts

| Script | Description |
|--------|-------------|
| `npm run build` | Compile TypeScript to JavaScript |
| `npm run start` | Start the application |
| `npm run start:dev` | Start in watch mode (development) |
| `npm run start:debug` | Start in debug mode |
| `npm run start:prod` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run lint:fix` | Run ESLint with auto-fix |
| `npm run format` | Format code with Prettier |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:cov` | Run tests with coverage |
| `npm run test:e2e` | Run end-to-end tests |
| `npm run prisma:generate` | Generate Prisma Client |
| `npm run prisma:migrate` | Run Prisma migrations |
| `npm run prisma:migrate:deploy` | Deploy migrations (production) |
| `npm run prisma:seed` | Seed the database |

---

## Testing

### Unit Tests

```bash
npm test
```

### End-to-End Tests

E2E tests require a running PostgreSQL database and Redis instance.

```bash
npm run test:e2e
```

### Test Coverage

```bash
npm run test:cov
```

---

## Linting & Formatting

```bash
# Run linter
npm run lint

# Auto-fix lint issues
npm run lint:fix

# Format code
npm run format
```

---

## Docker

### Build Image

```bash
docker build -t pdms-backend .
```

### Run Container

```bash
docker run -p 3000:3000 --env-file .env pdms-backend
```

### Docker Compose (example)

```yaml
version: '3.8'

services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    depends_on:
      - postgres
      - redis

  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: noro
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

---

## CI/CD

The project includes a GitHub Actions workflow (`.github/workflows/ci.yml`) that runs on every push and pull request to `main`.

### Pipeline Stages

1. **Lint** — ESLint static analysis
2. **Unit Tests** — Jest unit test suite
3. **End-to-End Tests** — Supertest API integration tests against PostgreSQL and Redis
4. **Build** — NestJS production build

### Service Containers

| Service | Image | Purpose |
|---------|-------|---------|
| PostgreSQL | `postgres:15-alpine` | E2E test database |
| Redis | `redis:7-alpine` | Cache and queue for tests |

---

## API Reference

### Authentication

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/auth/login` | Authenticate user | Public |
| `POST` | `/api/v1/auth/refresh` | Rotate refresh token | Public |
| `POST` | `/api/v1/auth/forgot-password` | Request password reset OTP | Public |
| `POST` | `/api/v1/auth/reset-password` | Reset password with OTP | Public |
| `GET` | `/api/v1/auth/me` | Get current user profile | Bearer |

### Orders

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/orders/track/:trackingNumber` | Public order tracking | Public |
| `GET` | `/api/v1/orders` | List orders | Bearer |
| `POST` | `/api/v1/orders` | Create order | Bearer |

### Pricing

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/pricing/quote` | Calculate delivery fare | Public |

### Payments

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `POST` | `/api/v1/payments/webhook` | Payment webhook handler | Signature |

### Admin

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/admin/dashboard` | Admin metrics dashboard | Bearer (ADMIN) |

### Health

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/api/v1/health` | Service and database status | Public |

---

## Project Structure

```
pdms-backend/
├── .github/
│   └── workflows/
│       └── ci.yml                # CI/CD pipeline
├── prisma/
│   ├── schema.prisma             # Database schema
│   ├── migrations/               # Migration history
│   └── seed.ts                   # Database seeder
├── src/
│   ├── audit/                    # Audit logging module
│   ├── auth/                     # Authentication module
│   ├── common/                   # Shared guards, decorators, filters, config
│   ├── dispatch/                 # Delivery dispatch module
│   ├── earnings/                 # Partner earnings module
│   ├── health/                   # Health check module
│   ├── notifications/            # Notifications module
│   ├── orders/                   # Order management module
│   ├── partners/                 # Partner management module
│   ├── payments/                 # Payments & webhooks module
│   ├── pricing/                  # Pricing quotes module
│   ├── support/                  # Support tickets module
│   ├── tracking/                 # Order tracking module
│   ├── uploads/                  # File uploads module
│   ├── users/                    # User management module
│   ├── app.module.ts             # Root module
│   └── main.ts                   # Application entry point
├── test/
│   ├── app.e2e-spec.ts           # End-to-end test suite
│   └── jest-e2e.json             # E2E Jest configuration
├── .env.example                  # Environment variable template
├── .prettierrc                   # Prettier configuration
├── eslint.config.js              # ESLint configuration
├── nest-cli.json                 # NestJS CLI configuration
├── package.json                  # Dependencies and scripts
├── tsconfig.json                 # TypeScript configuration
└── README.md                     # This file
```

---

## Security

- All secrets must be at least 32 characters in production
- JWT access and refresh tokens are separately signed
- Passwords are hashed with bcrypt (configurable salt rounds)
- Webhook signatures verified with constant-time comparison
- Rate limiting applied to sensitive endpoints (login, forgot password, webhooks)
- CORS configured with explicit origin allowlist
- Global exception filter prevents stack trace leakage
- Input validation via class-validator and class-transformer

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'feat: your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

### Commit Convention

This project follows [Conventional Commits](https://www.conventionalcommits.org/):

- `feat:` — New feature
- `fix:` — Bug fix
- `docs:` — Documentation changes
- `style:` — Formatting, missing semicolons, etc.
- `refactor:` — Code refactoring
- `test:` — Adding or updating tests
- `chore:` — Maintenance tasks

---

## License

This project is licensed under the **UNLICENSE** license.

---

## Support

For issues, feature requests, or questions, please open an issue in the repository.

**Author:** MoonlitCipher  
**Version:** 1.0.0
