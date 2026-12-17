#!/bin/bash
# NORO PDMS Production Environment Configuration
# ==============================================================================
# Run on the target server AFTER deploying the project
# Sets up production .env files and verifies configuration
# =============================================================================

set -e

echo ">>> NORO PDMS Production Environment Setup"

# =============================================================================
# BACKEND .env.production
# =============================================================================
echo ""
echo ">>> Configuring Backend Production Environment"

cat > /opt/norodelivers/pdms-backend/.env.production << 'BACKEOF'
# NORO PDMS Production Environment
# ================================
# Generated for deployment at norodelivers.in
# ================================

PORT=3000
NODE_ENV=production
API_PREFIX=/api/v1
FRONTEND_URL=https://norodelivers.in
CORS_ORIGINS=https://norodelivers.in,https://www.norodelivers.in

# ============================================================
# DATABASE (PostgreSQL)
# ============================================================
# Update this with your actual database password
DATABASE_URL=postgresql://noro_user:CHANGE_ME_AT_DEPLOYMENT@localhost:5432/noro?schema=public

# ============================================================
# REDIS (Cache & Real-time)
# ============================================================
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# ============================================================
# JWT AUTHENTICATION
# ============================================================
# These were generated during deployment script execution
# Never commit these to version control!
JWT_SECRET=CHANGE_ME_AT_DEPLOYMENT_MINIMUM_64_CHARS
JWT_REFRESH_SECRET=CHANGE_ME_AT_DEPLOYMENT_MINIMUM_64_CHARS
JWT_EXPIRATION=3600s
JWT_REFRESH_EXPIRATION=604800s

# BCrypt password hashing salt rounds
BCRYPT_SALT_ROUNDS=10

# ============================================================
# PAYMENTS & WEBHOOKS
# ============================================================
PAYMENT_WEBHOOK_SECRET=CHANGE_ME_AT_DEPLOYMENT_SECURE_SECRET

# ============================================================
# ADMIN ACCOUNT
# ============================================================
DEFAULT_ADMIN_EMAIL=admin@norodelivers.in
# DEFAULT_ADMIN_PASSWORD should be set on first login only
# Do not set a default production password for security

# ============================================================
# FILE UPLOADS
# ============================================================
UPLOAD_DIR=/var/www/norodelivers/backend/uploads
UPLOAD_MAX_SIZE=5242880
ALLOWED_FILE_TYPES=image/*,application/pdf,application/msword,application/vnd.openxmlformats-officedocument

# ============================================================
# OPTIONAL: Rate Limiting & Performance
# ============================================================
# RATE_LIMIT_WINDOW_SEC=60
# RATE_LIMIT_MAX=100
BACKEOF

echo "  ✅ Backend .env.production created"
echo "  ⚠️  Remember to update DATABASE_URL and JWT secrets!"

# =============================================================================
# FRONTEND .env.production
# =============================================================================
echo ""
echo ">>> Configuring Frontend Production Environment"

cat > /opt/norodelivers/pdms-frontend/.env.production << 'FREOF'
# NORO PDMS Frontend Production Environment
# ==========================================

VITE_API_URL=https://norodelivers.in/api/v1
VITE_WS_URL=wss://norodelivers.in/api/v1/tracking
FREOF

echo "  ✅ Frontend .env.production created"

# =============================================================================
# VERIFICATION
# =============================================================================
echo ""
echo ">>> Verification"

# Check backend .env exists and has required fields
if [ -f "/opt/norodelivers/pdms-backend/.env.production" ]; then
  echo "  ✅ Backend .env.production exists"
  
  # Check for placeholders that need changing
  if grep -q "CHANGE_ME_AT_DEPLOYMENT" /opt/norodelivers/pdms-backend/.env.production; then
    echo "  ⚠️  Production secrets need to be set (CHANGE_ME_AT_DEPLOYMENT found)"
  fi
else
  echo "  ❌ Backend .env.production missing"
fi

# Check frontend .env exists
if [ -f "/opt/norodelivers/pdms-frontend/.env.production" ]; then
  echo "  ✅ Frontend .env.production exists"
else
  echo "  ❌ Frontend .env.production missing"
fi

echo ""
echo ">>> Production environment setup complete!"
echo "  Remember to update secret values before going live."