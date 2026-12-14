import { ConfigService } from '@nestjs/config';

const INSECURE_PLACEHOLDERS = new Set([
  'super_secret_jwt_access_token_key_for_nextus_pdms_2026_dev',
  'super_secret_jwt_refresh_token_key_for_nextus_pdms_2026_dev',
  'super_secret_jwt_access_token_key_for_noro_pdms_2026_dev',
  'super_secret_jwt_refresh_token_key_for_noro_pdms_2026_dev',
  'whsec_dev_nextus_payment_secret_mock_signature_2026',
  'whsec_dev_noro_payment_secret_mock_signature_2026',
  'dev_jwt_secret_key_change_in_production_min_32_chars_12345678',
  'dev_refresh_jwt_secret_change_in_production_min_32_chars_87654321',
  'whsec_demo_secret_key_for_testing_123456',
]);

export function getSecuritySecret(
  configService: ConfigService,
  key: string,
  devFallback: string,
): string {
  const value = configService.get<string>(key);
  const isProd = configService.get<string>('NODE_ENV') === 'production';

  if (isProd) {
    if (!value || value.trim().length < 16 || INSECURE_PLACEHOLDERS.has(value.trim())) {
      throw new Error(
        `Missing or insecure ${key} in production environment. Refusing to use default fallback secret.`,
      );
    }
    return value.trim();
  }

  return value?.trim() || devFallback;
}

export function getAllowedOrigins(configService?: ConfigService): string[] {
  const configured =
    configService?.get<string>('CORS_ORIGINS') || process.env.CORS_ORIGINS || '';
  const frontendUrl =
    configService?.get<string>('FRONTEND_URL') || process.env.FRONTEND_URL || '';

  const list = [
    ...configured.split(','),
    ...frontendUrl.split(','),
    'capacitor://localhost',
    'ionic://localhost',
    'http://localhost',
    'https://localhost',
  ]
    .map((o) => o.trim())
    .filter(Boolean);

  return Array.from(new Set(list));
}

export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: string[],
  isProd: boolean,
): boolean {
  if (!origin) return true;
  if (allowedOrigins.includes(origin)) return true;
  if (!isProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }
  return false;
}
