import { describe, it, expect, beforeEach } from 'vitest';
import { api } from './client';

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
});
