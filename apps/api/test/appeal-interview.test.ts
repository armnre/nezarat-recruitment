import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import type { Db } from '../src/db/client.js';
import { applicantProfiles, applications, calls, committeeMembers, jobs, roles, tenants, userRoles, users } from '../src/db/schema.js';
import { setupDb, TEST_DB, testConfig } from './helpers.js';

type S = { sid: string; csrf: string; userId: string };

describe.skipIf(!TEST_DB)('مصاحبه و اعتراض', () => {
  let app: FastifyInstance;
  let db: Db;
  let end: () => Promise<void>;
  let tenantId = '';
  let admin: S, grad: S, core: S, sup: S, chair: S, applicant: S;
  let appId = '';

  const call = (s: S, method: 'GET' | 'POST', url: string, payload?: unknown) =>
    app.inject({ method, url, payload: payload as object, cookies: { sid: s.sid }, headers: { 'x-csrf-token': s.csrf } });
  const move = (s: S, to: string, note?: string) => call(s, 'POST', `/api/v1/applications/${appId}/status`, { to, note });
  const status = async () => (await db.select().from(applications).where(eq(applications.id, appId)))[0].status;

  async function login(mobile: string, role?: string): Promise<S> {
    const rq = await app.inject({ method: 'POST', url: '/api/v1/auth/otp/request', remoteAddress: `10.0.1.${mobile.slice(-2)}`, payload: { tenantSlug: 'shomal', mobile } });
    if (rq.statusCode >= 400) throw new Error(rq.body);
    const js = await db.select().from(jobs).where(eq(jobs.type, 'sms.otp'));
    const j = js.filter((x) => (x.payload as { mobile: string }).mobile === mobile).at(-1)!;
    const v = await app.inject({ method: 'POST', url: '/api/v1/auth/otp/verify', remoteAddress: `10.0.1.${mobile.slice(-2)}`, payload: { tenantSlug: 'shomal', mobile, code: (j.payload as { code: string }).code } });
    const [u0] = await db.select().from(users).where(and(eq(users.tenantId, tenantId), eq(users.mobile, mobile)));
    if (role) {
      const [r] = await db.select().from(roles).where(eq(roles.key, role));
      await db.insert(userRoles).values({ tenantId, userId: u0.id, roleId: r.id });
    }
    return { sid: v.cookies.find((x) => x.name === 'sid')!.value, csrf: v.json().csrfToken, userId: u0.id };
  }

  beforeAll(async () => {
    const s = await setupDb();
    db = s.db;
    end = () => s.pool.end();
    app = await buildApp(testConfig(), db);
    tenantId = (await db.select().from(tenants).where(eq(tenants.slug, 'shomal')))[0].id;
    const [c] = await db.insert(calls).values({ tenantId, title: 'فراخوان مرحله‌ای', status: 'published', opensAt: new Date(Date.now() - 86400000), closesAt: new Date(Date.now() + 86400000),
      workflow: { interview: true, minReviewers: 1, graduateReview: false, selectionReview: false } }).returning();
    applicant = await login('09140000001');
    admin = await login('09140000002', 'university_admin');
    grad = await login('09140000003', 'graduate_studies');
    core = await login('09140000004', 'selection_core');
    sup = await login('09140000005', 'supervisor');
    chair = await login('09140000006', 'committee_chair');
    await db.insert(committeeMembers).values({ tenantId, userId: chair.userId });
    await db.insert(applicantProfiles).values({ tenantId, userId: applicant.userId, stepCompleted: 3 });
    const [a] = await db.insert(applications).values({ tenantId, callId: c.id, applicantId: applicant.userId, status: 'committee_review', submittedAt: new Date() }).returning();
    appId = a.id;
  });
  afterAll(async () => { await app.close(); await end(); });

  it('دعوت به مصاحبه بدون زمان و مکان ممکن نیست و با آن ثبت و پیامک می‌شود', async () => {
    expect((await move(admin, 'interview')).statusCode).toBe(400);
    const at = new Date(Date.now() + 5 * 86400000).toISOString();
    const r = await call(admin, 'POST', `/api/v1/applications/${appId}/status`, { to: 'interview', interview: { at, location: 'ساختمان مرکزی، اتاق ۲۱۰' } });
    expect(r.statusCode).toBe(200);
    const a = (await call(applicant, 'GET', `/api/v1/applications/${appId}`)).json();
    expect(a.interviewLocation).toBe('ساختمان مرکزی، اتاق ۲۱۰');
    const sms = (await db.select().from(jobs)).filter((j) => j.type === 'sms.notify' && (j.payload as { templateKey: string }).templateKey === 'status.interview');
    expect((sms[0].payload as { params: { interviewLocation: string } }).params.interviewLocation).toContain('اتاق');
  });

  it('اعتراض فقط پس از رد، یک بار، و توسط خود متقاضی', async () => {
    expect((await call(applicant, 'POST', `/api/v1/applications/${appId}/appeal`, { body: 'x'.repeat(30) })).statusCode).toBe(400);
    await move(admin, 'scored'); await move(admin, 'rejected', 'امتیاز کافی نبود');
    expect((await call(admin, 'POST', `/api/v1/applications/${appId}/appeal`, { body: 'x'.repeat(30) })).statusCode).not.toBe(200);
    expect((await call(applicant, 'POST', `/api/v1/applications/${appId}/appeal`, { body: 'کوتاه' })).statusCode).toBe(400);
    expect((await call(applicant, 'POST', `/api/v1/applications/${appId}/appeal`, { body: 'سوابق پژوهشی من به‌درستی محاسبه نشده است.' })).statusCode).toBe(200);
    expect((await call(applicant, 'POST', `/api/v1/applications/${appId}/appeal`, { body: 'سوابق پژوهشی من به‌درستی محاسبه نشده است.' })).statusCode).toBe(409);
  });

  it('پذیرش اعتراض پرونده را به کمیته برمی‌گرداند؛ نقش‌های دیگر دسترسی ندارند', async () => {
    expect((await call(sup, 'GET', '/api/v1/admin/appeals')).statusCode).toBe(403);
    const list = (await call(admin, 'GET', '/api/v1/admin/appeals')).json() as { id: string }[];
    expect(list).toHaveLength(1);
    const r = await call(admin, 'POST', `/api/v1/admin/appeals/${list[0].id}/decide`, { decision: 'accepted', response: 'بازبینی امتیاز پژوهشی' });
    expect(r.statusCode).toBe(200);
    expect(await status()).toBe('committee_review');
    expect((await call(admin, 'POST', `/api/v1/admin/appeals/${list[0].id}/decide`, { decision: 'rejected', response: 'تکراری' })).statusCode).toBe(409);
    const info = (await call(applicant, 'GET', `/api/v1/applications/${appId}/appeal`)).json();
    expect(info.appeal.status).toBe('accepted');
    const titles = (s: S) => call(s, 'GET', '/api/v1/notifications').then((r) => r.json().items.map((x: { title: string }) => x.title));
    expect(await titles(admin)).toContain('اعتراض جدید ثبت شد');
    expect(await titles(applicant)).toContain('نتیجهٔ بررسی اعتراض');
    expect(await titles(applicant)).toContain('وضعیت پرونده شما تغییر کرد');
  });
});
