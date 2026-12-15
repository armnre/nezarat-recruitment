import argon2 from 'argon2';
import { and, desc, eq, ilike, isNull, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../../db/client.js';
import { committeeMembers, roles, sessions, tenants, userRoles, users } from '../../db/schema.js';
import { audit } from '../../lib/audit.js';
import { AppError, Errors } from '../../lib/errors.js';

const slugRe = /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/;
const hostRe = /^(?=.{3,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/;

export const tenantInputSchema = z.object({
  slug: z.string().trim().toLowerCase().regex(slugRe, 'شناسهٔ لاتین فقط حروف کوچک، عدد و خط تیره'),
  name: z.string().trim().min(2, 'نام دانشگاه الزامی است').max(200),
  hostname: z.string().trim().toLowerCase().regex(hostRe, 'دامنه نامعتبر است').nullable().optional(),
  status: z.enum(['active', 'suspended']).default('active'),
  plan: z.enum(['basic', 'pro', 'enterprise']).default('basic'),
  maxApplicants: z.coerce.number().int().min(1, 'حداقل ۱').max(1_000_000),
  maxCalls: z.coerce.number().int().min(1, 'حداقل ۱').max(10_000),
  subscriptionEndsAt: z.coerce.date().nullable().optional(),
});
export type TenantInput = z.infer<typeof tenantInputSchema>;

export const tenantAdminSchema = z.object({
  email: z.string().trim().toLowerCase().email('ایمیل نامعتبر است'),
  fullName: z.string().trim().min(2, 'نام الزامی است').max(120),
  password: z.string().min(12, 'رمز عبور باید حداقل ۱۲ کاراکتر باشد').max(200),
});

export const TENANT_ROLES = ['applicant', 'committee_member', 'committee_chair', 'university_admin', 'graduate_studies', 'selection_core', 'supervisor', 'academic_deputy', 'recruitment_board', 'faculty_dean', 'department_head'] as const;
const COMMITTEE = ['committee_member', 'committee_chair'];
export const userRolesSchema = z.object({ roles: z.array(z.enum(TENANT_ROLES)).max(TENANT_ROLES.length) });
export const createUserSchema = z.object({
  tenantId: z.string().uuid('دانشگاه را انتخاب کنید'),
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی الزامی است').max(120),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'شمارهٔ موبایل باید ۱۱ رقم و با ۰۹ شروع شود').nullable().optional(),
  email: z.string().trim().toLowerCase().email('ایمیل نامعتبر است').nullable().optional(),
  password: z.string().min(12, 'رمز عبور باید حداقل ۱۲ کاراکتر باشد').max(200).nullable().optional(),
  roles: z.array(z.enum(TENANT_ROLES)).min(1, 'حداقل یک نقش انتخاب کنید'),
}).refine((v) => v.mobile || v.email, { message: 'موبایل یا ایمیل الزامی است', path: ['mobile'] })
  .refine((v) => !v.password || v.email, { message: 'برای ورود با رمز، ایمیل لازم است', path: ['email'] });

export interface PlatformCtx { userId: string; ip?: string }

const uniqueViolation = (e: unknown) => { const x = e as { code?: string; cause?: { code?: string } }; return x.code === '23505' || x.cause?.code === '23505'; };

export class PlatformService {
  constructor(private db: Db) {}

  /** فهرست دانشگاه‌ها با آمار مصرف. */
  async listTenants() {
    const res = await this.db.execute<Record<string, unknown>>(sql`
      select t.id, t.slug, t.name, t.hostname, t.status, t.plan, t.max_applicants as "maxApplicants", t.max_calls as "maxCalls",
        t.subscription_ends_at as "subscriptionEndsAt", t.created_at as "createdAt",
        (select count(distinct a.applicant_id)::int from applications a where a.tenant_id = t.id and a.deleted_at is null) as "applicants",
        (select count(*)::int from calls c where c.tenant_id = t.id and c.deleted_at is null) as "calls",
        (select count(*)::int from users u where u.tenant_id = t.id and u.deleted_at is null) as "users"
      from tenants t order by t.created_at`);
    return res.rows;
  }

  async saveTenant(ctx: PlatformCtx, id: string | null, input: TenantInput) {
    const values = { ...input, hostname: input.hostname || null, subscriptionEndsAt: input.subscriptionEndsAt ?? null, updatedAt: new Date() };
    try {
      const [row] = id
        ? await this.db.update(tenants).set(values).where(eq(tenants.id, id)).returning()
        : await this.db.insert(tenants).values(values).returning();
      if (!row) throw Errors.notFound('دانشگاه');
      await audit(this.db, { tenantId: row.id, actorId: ctx.userId, action: id ? 'tenant.update' : 'tenant.create', entity: 'tenants', entityId: row.id, after: values, ip: ctx.ip });
      return row;
    } catch (e) {
      if (uniqueViolation(e)) throw Errors.conflict('شناسه یا دامنهٔ این دانشگاه تکراری است');
      throw e;
    }
  }

  async createTenantAdmin(ctx: PlatformCtx, tenantId: string, input: z.infer<typeof tenantAdminSchema>) {
    const [t] = await this.db.select({ id: tenants.id }).from(tenants).where(eq(tenants.id, tenantId));
    if (!t) throw Errors.notFound('دانشگاه');
    const hash = await argon2.hash(input.password, { type: argon2.argon2id });
    return this.db.transaction(async (tx) => {
      const [dup] = await tx.select({ id: users.id }).from(users).where(and(eq(users.tenantId, tenantId), eq(users.email, input.email), isNull(users.deletedAt)));
      if (dup) throw Errors.conflict('کاربری با این ایمیل در این دانشگاه وجود دارد');
      const [u] = await tx.insert(users).values({ tenantId, email: input.email, fullName: input.fullName, passwordHash: hash }).returning({ id: users.id });
      const [r] = await tx.select().from(roles).where(eq(roles.key, 'university_admin'));
      await tx.insert(userRoles).values({ tenantId, userId: u.id, roleId: r.id });
      await audit(tx, { tenantId, actorId: ctx.userId, action: 'user.create_admin', entity: 'users', entityId: u.id, after: { email: input.email }, ip: ctx.ip });
      return u;
    });
  }

  async listUsers(q: { tenantId?: string; search?: string; limit: number; offset: number }) {
    const s = q.search ? `%${q.search}%` : null;
    return this.db.select({
      id: users.id, fullName: users.fullName, mobile: users.mobile, email: users.email, status: users.status, lastLoginAt: users.lastLoginAt, createdAt: users.createdAt,
      tenantId: users.tenantId, tenantName: tenants.name,
      roles: sql<string[]>`coalesce((select array_agg(r.key order by r.key) from user_roles ur join roles r on r.id = ur.role_id where ur.user_id = ${users.id}), '{}')`,
    }).from(users).leftJoin(tenants, eq(tenants.id, users.tenantId))
      .where(and(isNull(users.deletedAt), q.tenantId ? eq(users.tenantId, q.tenantId) : undefined,
        s ? or(ilike(users.fullName, s), ilike(users.mobile, s), ilike(users.email, s)) : undefined))
      .orderBy(desc(users.createdAt)).limit(q.limit).offset(q.offset);
  }

  async setUserStatus(ctx: PlatformCtx, id: string, status: 'active' | 'suspended') {
    if (id === ctx.userId) throw new AppError(400, 'VALIDATION', 'نمی‌توانید حساب خودتان را تعلیق کنید');
    const [u] = await this.db.update(users).set({ status, updatedAt: new Date() }).where(and(eq(users.id, id), isNull(users.deletedAt))).returning({ id: users.id, tenantId: users.tenantId });
    if (!u) throw Errors.notFound('کاربر');
    if (status === 'suspended') await this.db.delete(sessions).where(eq(sessions.userId, id));
    await audit(this.db, { tenantId: u.tenantId, actorId: ctx.userId, action: 'user.status', entity: 'users', entityId: id, after: { status }, ip: ctx.ip });
    return { ok: true };
  }

  /** جایگزینی نقش‌های یک کاربر دانشگاه؛ عضویت کمیته هم هم‌گام می‌شود. */
  async setUserRoles(ctx: PlatformCtx, id: string, keys: readonly string[], dbx: Db = this.db) {
    const [u] = await dbx.select().from(users).where(and(eq(users.id, id), isNull(users.deletedAt)));
    if (!u) throw Errors.notFound('کاربر');
    if (!u.tenantId) throw new AppError(400, 'VALIDATION', 'نقش مدیر ارشد سامانه قابل تغییر نیست');
    const tenantId = u.tenantId;
    const wanted = [...new Set(keys)];
    const all = await dbx.select().from(roles);
    const ids = wanted.map((k) => all.find((r) => r.key === k)?.id).filter((x): x is string => !!x);
    const run = async (tx: Db) => {
      await tx.delete(userRoles).where(eq(userRoles.userId, id));
      if (ids.length) await tx.insert(userRoles).values(ids.map((roleId) => ({ tenantId, userId: id, roleId })));
      const committee = wanted.some((k) => COMMITTEE.includes(k));
      if (committee) {
        await tx.insert(committeeMembers).values({ tenantId, userId: id })
          .onConflictDoUpdate({ target: [committeeMembers.tenantId, committeeMembers.userId], set: { active: true } });
      } else {
        await tx.update(committeeMembers).set({ active: false }).where(and(eq(committeeMembers.tenantId, tenantId), eq(committeeMembers.userId, id)));
      }
      await tx.delete(sessions).where(eq(sessions.userId, id));
      await audit(tx, { tenantId, actorId: ctx.userId, action: 'user.roles', entity: 'users', entityId: id, after: { roles: wanted }, ip: ctx.ip });
    };
    if (dbx !== this.db) await run(dbx); else await this.db.transaction(async (tx) => run(tx as unknown as Db));
    return { ok: true };
  }

  async createUser(ctx: PlatformCtx, input: z.infer<typeof createUserSchema>) {
    const [t] = await this.db.select({ id: tenants.id }).from(tenants).where(eq(tenants.id, input.tenantId));
    if (!t) throw Errors.notFound('دانشگاه');
    const hash = input.password ? await argon2.hash(input.password, { type: argon2.argon2id }) : null;
    try {
      return await this.db.transaction(async (tx) => {
        const [u] = await tx.insert(users).values({ tenantId: t.id, fullName: input.fullName, mobile: input.mobile || null, email: input.email || null, passwordHash: hash }).returning({ id: users.id });
        await this.setUserRoles(ctx, u.id, input.roles, tx as unknown as Db);
        await audit(tx, { tenantId: t.id, actorId: ctx.userId, action: 'user.create', entity: 'users', entityId: u.id, after: { email: input.email, mobile: input.mobile }, ip: ctx.ip });
        return u;
      });
    } catch (e) {
      if (uniqueViolation(e)) throw Errors.conflict('کاربری با این موبایل یا ایمیل در این دانشگاه وجود دارد');
      throw e;
    }
  }

  /** حذف نرم کاربر: ورودش بسته می‌شود و از کمیته خارج می‌شود؛ سوابق پرونده‌ها حفظ می‌شود. */
  async deleteUser(ctx: PlatformCtx, id: string) {
    if (id === ctx.userId) throw new AppError(400, 'VALIDATION', 'نمی‌توانید حساب خودتان را حذف کنید');
    const [u] = await this.db.select().from(users).where(and(eq(users.id, id), isNull(users.deletedAt)));
    if (!u) throw Errors.notFound('کاربر');
    await this.db.transaction(async (tx) => {
      // آزاد کردن موبایل/ایمیل برای ثبت‌نام دوباره
      await tx.update(users).set({ deletedAt: new Date(), status: 'suspended', mobile: null, email: null, updatedAt: new Date() }).where(eq(users.id, id));
      await tx.delete(sessions).where(eq(sessions.userId, id));
      await tx.delete(userRoles).where(eq(userRoles.userId, id));
      if (u.tenantId) await tx.update(committeeMembers).set({ active: false }).where(and(eq(committeeMembers.tenantId, u.tenantId), eq(committeeMembers.userId, id)));
      await audit(tx, { tenantId: u.tenantId, actorId: ctx.userId, action: 'user.delete', entity: 'users', entityId: id, before: { email: u.email, mobile: u.mobile }, ip: ctx.ip });
    });
    return { ok: true };
  }

  /** گزارش عملکرد همهٔ دانشگاه‌ها. */
  async performance() {
    const res = await this.db.execute<Record<string, unknown>>(sql`
      select t.id, t.name, t.status, t.plan, t.max_applicants as "maxApplicants", t.max_calls as "maxCalls", t.subscription_ends_at as "subscriptionEndsAt",
        (select count(distinct a.applicant_id)::int from applications a where a.tenant_id = t.id and a.deleted_at is null) as "applicants",
        (select count(*)::int from applications a where a.tenant_id = t.id and a.deleted_at is null and a.status <> 'draft') as "submitted",
        (select count(*)::int from applications a where a.tenant_id = t.id and a.deleted_at is null and a.status = 'accepted') as "accepted",
        (select count(*)::int from calls c where c.tenant_id = t.id and c.deleted_at is null and c.status = 'published') as "activeCalls",
        (select count(*)::int from evaluations e where e.tenant_id = t.id and e.submitted_at is not null) as "evaluations",
        (select count(*)::int from sms_logs s where s.tenant_id = t.id and s.created_at > now() - interval '30 days') as "sms30d",
        (select count(*)::int from sms_logs s where s.tenant_id = t.id and s.status = 'failed' and s.created_at > now() - interval '30 days') as "smsFailed30d",
        (select max(l.created_at) from audit_logs l where l.tenant_id = t.id) as "lastActivity"
      from tenants t order by t.name`);
    return res.rows;
  }
}

export const listUsersQuery = z.object({
  tenantId: z.string().uuid().optional(), search: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50), offset: z.coerce.number().int().min(0).default(0),
});
