import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { api, authApi, dispatchApi, ordersApi, uploadsApi } from './client';

// Mock localStorage in Node environment
const storageMock = (() => {
  let store = {};
  return {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = value.toString(); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
})();

globalThis.localStorage = storageMock;

describe('ApiClient Unit Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stores and retrieves noro access and refresh tokens', () => {
    api.setTokens('sample_access_jwt', 'sample_refresh_jwt');
    expect(api.getToken()).toBe('sample_access_jwt');
    expect(localStorage.getItem('noro_access_token')).toBe('sample_access_jwt');
    expect(localStorage.getItem('noro_refresh_token')).toBe('sample_refresh_jwt');
  });

  it('manages user profile object in storage', () => {
    const user = { id: 'usr-1', name: 'Devi Kumar', role: 'CUSTOMER' };
    api.setUser(user);
    expect(api.getUser()).toEqual(user);
  });

  it('clears all session and legacy tokens completely', () => {
    api.setTokens('access123', 'refresh123');
    api.setUser({ name: 'Test' });
    api.clearTokens();
    expect(api.getToken()).toBeNull();
    expect(api.getUser()).toBeNull();
    expect(localStorage.getItem('noro_access_token')).toBeNull();
    expect(localStorage.getItem('nextus_access_token')).toBeNull();
  });

  it('resolves relative upload URLs against API origin', () => {
    expect(uploadsApi.resolveUrl('/uploads/kyc/test.jpg')).toBe(
      `${api.origin}/uploads/kyc/test.jpg`,
    );
    expect(uploadsApi.resolveUrl('https://cdn.example.com/a.jpg')).toBe(
      'https://cdn.example.com/a.jpg',
    );
  });

  it('calls password reset and dispatch offer endpoints with expected payloads', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { message: 'ok' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await authApi.forgotPassword('9876543210');
    await authApi.resetPassword('9876543210', '123456', 'StrongPass99');
    await dispatchApi.getOffers();
    await ordersApi.submitReview('ord-1', { rating: 5, comment: 'Fast' });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      `${api.baseUrl}/auth/forgot-password`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ identifier: '9876543210' }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${api.baseUrl}/auth/reset-password`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          identifier: '9876543210',
          otp: '123456',
          newPassword: 'StrongPass99',
        }),
      }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      `${api.baseUrl}/dispatch/offers`,
      expect.objectContaining({ method: 'GET' }),
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      `${api.baseUrl}/orders/ord-1/review`,
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ rating: 5, comment: 'Fast' }),
      }),
    );
  });

  it('sends FormData uploads without JSON content-type header', async () => {
    api.setTokens('access-xyz', 'refresh-xyz');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { url: '/uploads/kyc/doc.png' } }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const file = new Blob(['binary'], { type: 'image/png' });
    const res = await uploadsApi.upload(file, 'kyc');

    expect(res).toEqual({ url: '/uploads/kyc/doc.png' });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${api.baseUrl}/uploads?category=kyc`);
    expect(init.body).toBeInstanceOf(FormData);
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.headers['Authorization']).toBe('Bearer access-xyz');
  });

  it('deduplicates concurrent 401 token refreshes and retries pending requests', async () => {
    api.setTokens('expired-access', 'valid-refresh');
    let refreshCalls = 0;

    const fetchMock = vi.fn(async (url, init) => {
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        return {
          ok: true,
          json: async () => ({
            data: { accessToken: 'fresh-access', refreshToken: 'fresh-refresh' },
          }),
        };
      }
      if (init.headers.Authorization === 'Bearer expired-access') {
        return {
          ok: false,
          status: 401,
          json: async () => ({ message: 'Unauthorized' }),
        };
      }
      return {
        ok: true,
        json: async () => ({ data: { okFor: url } }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const [a, b] = await Promise.all([api.get('/orders'), api.get('/notifications')]);

    expect(refreshCalls).toBe(1);
    expect(a).toEqual({ okFor: `${api.baseUrl}/orders` });
    expect(b).toEqual({ okFor: `${api.baseUrl}/notifications` });
    expect(api.getToken()).toBe('fresh-access');
  });
});
