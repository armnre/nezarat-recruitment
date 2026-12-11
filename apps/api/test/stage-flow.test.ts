import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import type { Db } from '../src/db/client.js';
import { applicantProfiles, applications, calls, committeeMembers, jobs, roles, tenants, userRoles, users } from '../src/db/schema.js';
import { setupDb, TEST_DB, testConfig } from './helpers.js';

type S = { sid: string; csrf: string; userId: string };

describe.skipIf(!TEST_DB)('گردش کار مرحله‌ای: تحصیلات تکمیلی، هستهٔ گزینش و ناظر', () => {
  let app: FastifyInstance;
  let db: Db;
  let end: () => Promise<void>;
  let tenantId = '';
  let admin: S, grad: S, core: S, sup: S, chair: S;
  let appId = '';

  const call = (s: S, method: 'GET' | 'POST', url: string, payload?: unknown) =>
    app.inject({ method, url, payload: payload as object, cookies: { sid: s.sid }, headers: { 'x-csrf-token': s.csrf } });
  const move = (s: S, to: string, note?: string) => call(s, 'POST', `/api/v1/applications/${appId}/status`, { to, note });
  const status = async () => (await db.select().from(applications).where(eq(applications.id, appId)))[0].status;

  async function login(mobile: string, role?: string): Promise<S> {
    const rq = await app.inject({ method: 'POST', url: '/api/v1/auth/otp/request', remoteAddress: `10.0.0.${mobile.slice(-2)}`, payload: { tenantSlug: 'shomal', mobile } });
    if (rq.statusCode >= 400) throw new Error(rq.body);
    const js = await db.select().from(jobs).where(eq(jobs.type, 'sms.otp'));
    const j = js.filter((x) => (x.payload as { mobile: string }).mobile === mobile).at(-1)!;
    const v = await app.inject({ method: 'POST', url: '/api/v1/auth/otp/verify', remoteAddress: `10.0.0.${mobile.slice(-2)}`, payload: { tenantSlug: 'shomal', mobile, code: (j.payload as { code: string }).code } });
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
      workflow: { interview: false, minReviewers: 1, graduateReview: true, selectionReview: true } }).returning();
    const applicant = await login('09130000001');
    admin = await login('09130000002', 'university_admin');
    grad = await login('09130000003', 'graduate_studies');
    core = await login('09130000004', 'selection_core');
    sup = await login('09130000005', 'supervisor');
    chair = await login('09130000006', 'committee_chair');
    await db.insert(committeeMembers).values({ tenantId, userId: chair.userId });
    await db.insert(applicantProfiles).values({ tenantId, userId: applicant.userId, stepCompleted: 3 });
    const [a] = await db.insert(applications).values({ tenantId, callId: c.id, applicantId: applicant.userId, status: 'screening', submittedAt: new Date() }).returning();
    appId = a.id;
  });
  afterAll(async () => { await app.close(); await end(); });

  it('مرحلهٔ تحصیلات تکمیلی قابل دور زدن نیست (نه با تغییر وضعیت، نه با تخصیص داور)', async () => {
    expect((await move(admin, 'committee_review')).statusCode).not.toBe(200);
    const members = (await call(chair, 'GET', '/api/v1/committee/members')).json() as { id: string }[];
    expect((await call(chair, 'POST', `/api/v1/committee/applications/${appId}/assignments`, { memberIds: [members[0].id] })).statusCode).toBe(400);
    expect(await status()).toBe('screening');
  });

  it('ارجاع به تحصیلات تکمیلی به مسئول مرحله اطلاع می‌دهد و یادآوری زمان‌بندی می‌کند', async () => {
    expect((await move(grad, 'graduate_review')).statusCode).toBe(403);
    expect((await move(admin, 'graduate_review')).statusCode).toBe(200);
    const all = await db.select().from(jobs);
    const forGrad = all.filter((j) => (j.payload as { userId?: string }).userId === grad.userId);
    expect(forGrad.some((j) => j.type === 'sms.notify' && (j.payload as { templateKey: string }).templateKey === 'stage.pending')).toBe(true);
    const rem = forGrad.find((j) => j.type === 'reminder.stage');
    expect(rem).toBeTruthy();
    expect(rem!.runAt.getTime()).toBeGreaterThan(Date.now() + 2 * 86400000);
  });

  it('ناظر می‌بیند ولی نمی‌تواند تغییر دهد؛ رویدادنگار برایش باز است', async () => {
    expect((await call(sup, 'GET', `/api/v1/committee/applications/${appId}`)).statusCode).toBe(200);
    expect((await call(sup, 'GET', '/api/v1/admin/audit')).statusCode).toBe(200);
    expect((await move(sup, 'committee_review')).statusCode).toBe(403);
    expect((await call(grad, 'GET', '/api/v1/admin/audit')).statusCode).toBe(403);
  });

  it('تحصیلات تکمیلی فقط در مرحلهٔ خود اقدام می‌کند', async () => {
    expect((await move(core, 'committee_review')).statusCode).toBe(403);
    expect((await move(grad, 'committee_review', 'سوابق تحصیلی تأیید شد')).statusCode).toBe(200);
    expect(await status()).toBe('committee_review');
    expect((await move(grad, 'scored')).statusCode).toBe(403);
  });

  it('پس از امتیازدهی، تصمیم نهایی بدون هستهٔ گزینش ممکن نیست', async () => {
    await db.update(applications).set({ status: 'scored' }).where(eq(applications.id, appId));
    expect((await move(admin, 'accepted')).statusCode).not.toBe(200);
    expect((await move(admin, 'selection_review')).statusCode).toBe(200);
    expect((await move(grad, 'accepted')).statusCode).toBe(403);
    expect((await move(core, 'accepted', 'صلاحیت عمومی تأیید شد')).statusCode).toBe(200);
    expect(await status()).toBe('accepted');
  });
});
