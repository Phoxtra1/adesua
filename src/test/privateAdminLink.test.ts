import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { webcrypto } from 'node:crypto';
import { digest, exchangePrivateLink, validPrivateSession } from '../../supabase/functions/_shared/private-admin';
import { initializePrivateAdmin, privateAdminToken } from '@/lib/adminSession';
import { supabase } from '@/integrations/supabase/client';

vi.mock('@/integrations/supabase/client', () => ({ supabase: { functions: { invoke: vi.fn() } } }));

// These are isolated test credentials, never deployed or accepted by the live app.
const testKey = 'isolated-test-owner-key-with-32-characters';
const testToken = 'a'.repeat(64);

function fakeServer() {
  const sessions = new Map<string, any>();
  const admin = {
    rpc: vi.fn().mockResolvedValue({ data: true, error: null }),
    from: vi.fn((table: string) => ({
      insert: vi.fn(async (row: any) => { sessions.set(row.token_hash, row); return { error: null }; }),
      delete: () => ({ eq: vi.fn().mockResolvedValue({ error: null }) }),
      select: () => ({ eq: (_column: string, hash: string) => ({ maybeSingle: async () => ({ data: table === 'admin_device_sessions' ? sessions.get(hash) || null : null, error: null }) }) }),
    })),
  };
  return { admin, sessions };
}

describe('Private admin links', () => {
  beforeEach(() => { vi.stubGlobal('crypto', webcrypto); localStorage.clear(); window.history.replaceState(null, '', '/admin/users'); });
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it('exchanges the owner link for a server-stored hashed device session', async () => {
    const { admin, sessions } = fakeServer();
    const result = await exchangePrivateLink(admin, testKey, testKey, 'isolated-test');
    expect(result.status).toBe(200);
    expect(result.token).toMatch(/^[a-f0-9]{64}$/);
    expect(sessions.has(result.token!)).toBe(false);
    expect(await validPrivateSession(admin, result.token!, testKey)).toBe(true);
    expect(admin.rpc).toHaveBeenCalledWith('return_admin_link_attempt', { _key: 'admin-link:all' });
  });

  it('never creates a session for a wrong link or missing configuration', async () => {
    const { admin, sessions } = fakeServer();
    expect((await exchangePrivateLink(admin, 'wrong-key', testKey, 'isolated-test')).status).toBe(403);
    expect((await exchangePrivateLink(admin, testKey, undefined, 'isolated-test')).status).toBe(503);
    expect(sessions.size).toBe(0);
  });

  it('refuses link checks when the atomic attempt limit is exhausted or unavailable', async () => {
    const { admin, sessions } = fakeServer();
    admin.rpc.mockResolvedValueOnce({ data: false, error: null });
    expect((await exchangePrivateLink(admin, testKey, testKey, 'isolated-test')).status).toBe(429);
    expect(admin.rpc).toHaveBeenCalledTimes(1);
    expect(sessions.size).toBe(0);
  });

  it('rejects strangers, forged tokens, expired sessions and rotated owner links', async () => {
    const { admin, sessions } = fakeServer();
    expect(await validPrivateSession(admin, null, testKey)).toBe(false);
    expect(await validPrivateSession(admin, testToken, testKey)).toBe(false);
    sessions.set(await digest(testToken), { key_version: await digest(testKey), expires_at: new Date(Date.now() + 100000).toISOString() });
    expect(await validPrivateSession(admin, testToken, testKey)).toBe(true);
    expect(await validPrivateSession(admin, 'b'.repeat(64), testKey)).toBe(false);
    expect(await validPrivateSession(admin, testToken, testKey + '-rotated')).toBe(false);
    sessions.get(await digest(testToken)).expires_at = new Date(Date.now() - 1000).toISOString();
    expect(await validPrivateSession(admin, testToken, testKey)).toBe(false);
  });

  it('erases the key from the address and keeps only the device session after exchange', async () => {
    window.history.replaceState(null, '', '/admin/users#admin-key=' + testKey);
    const invoke = vi.spyOn(supabase.functions, 'invoke').mockImplementation(async () => {
      expect(window.location.hash).toBe('');
      return { data: { token: testToken, expiresAt: new Date(Date.now() + 100000).toISOString() }, error: null } as any;
    });
    await initializePrivateAdmin();
    expect(invoke).toHaveBeenCalledWith('cloud-data', { body: { action: 'admin_link_exchange', key: testKey } });
    expect(privateAdminToken()).toBe(testToken);
    expect(localStorage.getItem('adesua-private-admin-session')).not.toContain(testKey);
    await initializePrivateAdmin();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it('does not create device access when exchange is rejected', async () => {
    window.history.replaceState(null, '', '/admin/users#admin-key=' + testKey);
    vi.spyOn(supabase.functions, 'invoke').mockResolvedValue({ data: { error: 'Invalid link' }, error: null } as any);
    await expect(initializePrivateAdmin()).rejects.toThrow('could not be opened');
    expect(privateAdminToken()).toBeNull();
    expect(window.location.hash).toBe('');
  });
});