import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import type { Db } from '../src/db/client.js';
import { jobs, notifications, tenants, users } from '../src/db/schema.js';
import { setupDb, TEST_DB, testConfig } from './helpers.js';

type S = { sid: string; csrf: string; userId: string };

describe.skipIf(!TEST_DB)('مرکز اعلان‌ها', () => {
  let app: FastifyInstance;
  let db: Db;
  let end: () => Promise<void>;
  let tenantId = '';
  let a: S, b: S;
  const call = (s: S, method: 'GET' | 'POST', url: string) =>
    app.inject({ method, url, cookies: { sid: s.sid }, headers: { 'x-csrf-token': s.csrf } });

  async function login(mobile: string): Promise<S> {
    const ip = `10.0.2.${mobile.slice(-2)}`;
    await app.inject({ method: 'POST', url: '/api/v1/auth/otp/request', remoteAddress: ip, payload: { tenantSlug: 'shomal', mobile } });
    const j = (await db.select().from(jobs).where(eq(jobs.type, 'sms.otp'))).filter((x) => (x.payload as { mobile: string }).mobile === mobile).at(-1)!;
    const v = await app.inject({ method: 'POST', url: '/api/v1/auth/otp/verify', remoteAddress: ip, payload: { tenantSlug: 'shomal', mobile, code: (j.payload as { code: string }).code } });
    const [u] = await db.select().from(users).where(and(eq(users.tenantId, tenantId), eq(users.mobile, mobile)));
    return { sid: v.cookies.find((x) => x.name === 'sid')!.value, csrf: v.json().csrfToken, userId: u.id };
  }

  beforeAll(async () => {
    const s = await setupDb();
    db = s.db; end = () => s.pool.end();
    app = await buildApp(testConfig(), db);
    tenantId = (await db.select().from(tenants).where(eq(tenants.slug, 'shomal')))[0].id;
    a = await login('09150000011');
    b = await login('09150000012');
    await db.insert(notifications).values([
      { tenantId, userId: a.userId, channel: 'inapp', title: 'اول', body: 'متن' },
      { tenantId, userId: a.userId, channel: 'inapp', title: 'دوم', body: 'متن' },
      { tenantId, userId: b.userId, channel: 'inapp', title: 'مال دیگری', body: 'متن' },
    ]);
  });
  afterAll(async () => { await app.close(); await end(); });

  it('هر کاربر فقط اعلان‌های خودش را می‌بیند', async () => {
    const r = (await call(a, 'GET', '/api/v1/notifications')).json();
    expect(r.unread).toBe(2);
    expect(r.items.map((x: { title: string }) => x.title)).not.toContain('مال دیگری');
  });

  it('خواندن اعلان دیگران اثری ندارد و خواندن همه شمارنده را صفر می‌کند', async () => {
    const other = (await call(b, 'GET', '/api/v1/notifications')).json().items[0].id;
    await call(a, 'POST', `/api/v1/notifications/${other}/read`);
    expect((await call(b, 'GET', '/api/v1/notifications')).json().unread).toBe(1);
    const mine = (await call(a, 'GET', '/api/v1/notifications')).json().items[0].id;
    await call(a, 'POST', `/api/v1/notifications/${mine}/read`);
    expect((await call(a, 'GET', '/api/v1/notifications')).json().unread).toBe(1);
    await call(a, 'POST', '/api/v1/notifications/read-all');
    expect((await call(a, 'GET', '/api/v1/notifications')).json().unread).toBe(0);
  });

  it('بدون ورود قابل دسترسی نیست', async () => {
    expect((await app.inject({ method: 'GET', url: '/api/v1/notifications' })).statusCode).toBe(401);
  });
});
