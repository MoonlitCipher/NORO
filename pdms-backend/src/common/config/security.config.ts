import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

const MIN_SECRET_LENGTH = 32;

// Check if production environment
function isProduction(configService?: ConfigService): boolean {
  return configService?.get<string>('NODE_ENV') === 'production';
}

export function getSecuritySecret(
  configService: ConfigService,
  key: string,
  devFallback?: string,
): string {
  const value = configService.get<string>(key);
  const isProd = isProduction(configService);

  if (isProd) {
    if (!value || value.trim().length < MIN_SECRET_LENGTH) {
      throw new Error(
        `Missing or insecure ${key} in production environment. ` +
          `Set ${key} in your environment variables with at least ${MIN_SECRET_LENGTH} characters.`,
      );
    }
    // Additional entropy check: verify the secret has sufficient complexity
    const uniqueChars = new Set(value.trim()).size;
    if (uniqueChars < 16) {
      throw new Error(
        `${key} must contain at least 16 unique characters for adequate entropy.`,
      );
    }
    return value.trim();
  }

  // Development mode: require explicit opt-in to use fallbacks
  if (devFallback) {
    if (!value || value.trim().length === 0) {
      // Value is empty, use fallback
      if (devFallback.trim().length < MIN_SECRET_LENGTH) {
        throw new Error(
          `Development ${key} fallback must be at least ${MIN_SECRET_LENGTH} characters. ` +
            `Generate a secure secret using: openssl rand -hex 32`,
        );
      }
      return devFallback.trim();
    }
    // Value is provided, validate length; fall back to the dev fallback if insecure
    if (value.trim().length < MIN_SECRET_LENGTH) {
      if (devFallback.trim().length < MIN_SECRET_LENGTH) {
        throw new Error(
          `Development ${key} fallback must be at least ${MIN_SECRET_LENGTH} characters. ` +
            `Generate a secure secret using: openssl rand -hex 32`,
        );
      }
      return devFallback.trim();
    }
    return value.trim();
  }

  // No value and no fallback - error in both prod and dev
  throw new Error(
    `Missing required ${key} configuration. ` +
      `Set ${key} in your .env file.`,
  );
}

export function getAllowedOrigins(configService?: ConfigService): string[] {
  const configured =
    configService?.get<string>('CORS_ORIGINS') || process.env.CORS_ORIGINS || '';
  const frontendUrl =
    configService?.get<string>('FRONTEND_URL') || process.env.FRONTEND_URL || '';

  // In production, only allow explicitly configured origins
  // Never auto-include localhost or wildcard origins in production
  const list: string[] = [];

  if (isProduction(configService)) {
    // Production: only explicitly configured origins, exclude localhost
    const origins = [configured, frontendUrl]
      .filter((o) => o)
      .join(',')
      .split(',')
      .map((o) => o.trim())
      .filter((o) => o && o !== 'http://localhost' && o !== 'https://localhost');
    return Array.from(new Set(origins));
  }

  // Development: allow localhost and common dev origins, but be restrictive
  const devOrigins = [
    'http://localhost',
    'https://localhost',
    'http://127.0.0.1',
    'https://127.0.0.1',
  ];

  const allOrigins = [
    ...(configured.split(',').map((o) => o.trim()).filter(Boolean)),
    ...(frontendUrl.split(',').map((o) => o.trim()).filter(Boolean)),
    ...devOrigins,
    'capacitor://localhost',
    'ionic://localhost',
  ];

  return Array.from(new Set(allOrigins));
}

export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: string[],
  isProd: boolean,
): boolean {
  if (!origin) return false; // Changed: require origin explicitly

  if (allowedOrigins.includes(origin)) return true;

  // In production, never allow localhost as fallback
  if (isProd) {
    return false;
  }

  // In development, allow localhost origins for local development
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }

  return false;
}