import { and, asc, eq, inArray, isNull } from 'drizzle-orm';
import type { z } from 'zod';
import type { headInputSchema, orgUnitInputSchema, ProgramInput } from '@nezarat/shared';
import type { Db } from '../../db/client.js';
import { calls, departments, faculties, orgUnits, programs, roles, staffScopes, userRoles, users } from '../../db/schema.js';
import { requirePermission, scoped, type TenantContext } from '../../lib/tenant.js';
import { Errors } from '../../lib/errors.js';
import { audit } from '../../lib/audit.js';

const HEAD_ROLE = { faculty: 'faculty_dean', department: 'department_head' } as const;

/** ساختار آموزشی (دانشکده ← گروه ← رشته)، مسئولان دانشکده/گروه و نمودار سازمانی. */
export class OrgService {
  constructor(private db: Db) {}

  // ---------- درخت آموزشی ----------
  async tree(ctx: TenantContext) {
    const [fs, ds, ps, heads] = await Promise.all([
      this.db.select().from(faculties).where(scoped(ctx, faculties)).orderBy(asc(faculties.createdAt)),
      this.db.select().from(departments).where(scoped(ctx, departments)).orderBy(asc(departments.createdAt)),
      this.db.select().from(programs).where(scoped(ctx, programs)).orderBy(asc(programs.sortOrder), asc(programs.createdAt)),
      this.db.select({ facultyId: staffScopes.facultyId, departmentId: staffScopes.departmentId, userId: users.id, fullName: users.fullName, mobile: users.mobile })
        .from(staffScopes).innerJoin(users, eq(users.id, staffScopes.userId))
        .where(and(eq(staffScopes.tenantId, ctx.tenantId), isNull(users.deletedAt))),
    ]);
    const canSeeContacts = ctx.permissions.includes('org.manage');
    const head = (h?: (typeof heads)[number]) => h ? { userId: h.userId, fullName: h.fullName, mobile: canSeeContacts ? h.mobile : null } : null;
    return fs.map((f) => ({
      id: f.id, name: f.name, head: head(heads.find((h) => h.facultyId === f.id)),
      departments: ds.filter((d) => d.facultyId === f.id).map((d) => ({
        id: d.id, name: d.name, head: head(heads.find((h) => h.departmentId === d.id)),
        programs: ps.filter((p) => p.departmentId === d.id).map((p) => ({ id: p.id, name: p.name, degree: p.degree, active: p.active })),
      })),
    }));
  }

  private async assertDepartment(ctx: TenantContext, id: string) {
    const [d] = await this.db.select({ id: departments.id }).from(departments).where(scoped(ctx, departments, eq(departments.id, id)));
    if (!d) throw Errors.validation('گروه آموزشی نامعتبر است');
  }

  async saveProgram(ctx: TenantContext, id: string | null, input: ProgramInput) {
    requirePermission(ctx, 'org.manage');
    await this.assertDepartment(ctx, input.departmentId);
    const values = { departmentId: input.departmentId, name: input.name, degree: input.degree, active: input.active };
    const [row] = id
      ? await this.db.update(programs).set(values).where(scoped(ctx, programs, eq(programs.id, id))).returning()
      : await this.db.insert(programs).values({ ...values, tenantId: ctx.tenantId }).returning();
    if (!row) throw Errors.notFound('رشته');
    await audit(this.db, { tenantId: ctx.tenantId, actorId: ctx.userId, action: id ? 'program.update' : 'program.create', entity: 'programs', entityId: row.id, after: values, ip: ctx.ip });
    return row;
  }

  async removeProgram(ctx: TenantContext, id: string) {
    requirePermission(ctx, 'org.manage');
    const [c] = await this.db.select({ id: calls.id }).from(calls).where(scoped(ctx, calls, eq(calls.programId, id))).limit(1);
    if (c) throw Errors.validation('این رشته در فراخوان‌ها استفاده شده است؛ به جای حذف، آن را غیرفعال کنید');
    const [r] = await this.db.update(programs).set({ deletedAt: new Date() }).where(scoped(ctx, programs, eq(programs.id, id))).returning();
    if (!r) throw Errors.notFound('رشته');
    await audit(this.db, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'program.delete', entity: 'programs', entityId: id, ip: ctx.ip });
  }

  // ---------- رئیس دانشکده / مدیر گروه ----------
  async setHead(ctx: TenantContext, input: z.infer<typeof headInputSchema>) {
    requirePermission(ctx, 'org.manage');
    const t = input.kind === 'faculty' ? faculties : departments;
    const [target] = await this.db.select({ id: t.id }).from(t).where(scoped(ctx, t, eq(t.id, input.id)));
    if (!target) throw Errors.notFound();
    const roleKey = HEAD_ROLE[input.kind];
    return this.db.transaction(async (tx) => {
      let [u] = await tx.select().from(users).where(and(eq(users.tenantId, ctx.tenantId), eq(users.mobile, input.mobile), isNull(users.deletedAt)));
      if (!u) [u] = await tx.insert(users).values({ tenantId: ctx.tenantId, mobile: input.mobile, fullName: input.fullName }).returning();
      else if (!u.fullName) await tx.update(users).set({ fullName: input.fullName }).where(eq(users.id, u.id));
      await this.clearHead(tx as unknown as Db, ctx, input.kind, input.id);
      await tx.insert(staffScopes).values({ tenantId: ctx.tenantId, userId: u.id, roleKey, facultyId: input.kind === 'faculty' ? input.id : null, departmentId: input.kind === 'department' ? input.id : null });
      const [role] = await tx.select().from(roles).where(eq(roles.key, roleKey));
      await tx.insert(userRoles).values({ tenantId: ctx.tenantId, userId: u.id, roleId: role.id }).onConflictDoNothing();
      await audit(tx, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'org.head.set', entity: input.kind, entityId: input.id, after: { userId: u.id, role: roleKey }, ip: ctx.ip });
      return { userId: u.id };
    });
  }

  async removeHead(ctx: TenantContext, kind: 'faculty' | 'department', id: string) {
    requirePermission(ctx, 'org.manage');
    await this.db.transaction(async (tx) => {
      await this.clearHead(tx as unknown as Db, ctx, kind, id);
      await audit(tx, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'org.head.remove', entity: kind, entityId: id, ip: ctx.ip });
    });
  }

  /** حذف مسئول فعلی؛ اگر آن شخص دیگر هیچ محدوده‌ای با این نقش نداشته باشد نقش هم از او گرفته می‌شود. */
  private async clearHead(tx: Db, ctx: TenantContext, kind: 'faculty' | 'department', id: string) {
    const roleKey = HEAD_ROLE[kind];
    const col = kind === 'faculty' ? staffScopes.facultyId : staffScopes.departmentId;
    const old = await tx.delete(staffScopes).where(and(eq(staffScopes.tenantId, ctx.tenantId), eq(staffScopes.roleKey, roleKey), eq(col, id))).returning();
    const [role] = await tx.select().from(roles).where(eq(roles.key, roleKey));
    for (const o of old) {
      const [left] = await tx.select({ id: staffScopes.id }).from(staffScopes).where(and(eq(staffScopes.userId, o.userId), eq(staffScopes.roleKey, roleKey))).limit(1);
      if (!left) await tx.delete(userRoles).where(and(eq(userRoles.userId, o.userId), eq(userRoles.roleId, role.id)));
    }
  }

  // ---------- نمودار سازمانی ----------
  async chart(ctx: TenantContext) {
    return this.db.select({ id: orgUnits.id, parentId: orgUnits.parentId, name: orgUnits.name, kind: orgUnits.kind, facultyId: orgUnits.facultyId, departmentId: orgUnits.departmentId, sortOrder: orgUnits.sortOrder })
      .from(orgUnits).where(scoped(ctx, orgUnits)).orderBy(asc(orgUnits.sortOrder), asc(orgUnits.createdAt));
  }

  async saveUnit(ctx: TenantContext, id: string | null, input: z.infer<typeof orgUnitInputSchema>) {
    requirePermission(ctx, 'org.manage');
    if (input.parentId) {
      const [p] = await this.db.select({ id: orgUnits.id }).from(orgUnits).where(scoped(ctx, orgUnits, eq(orgUnits.id, input.parentId)));
      if (!p || input.parentId === id) throw Errors.validation('واحد بالادستی نامعتبر است');
    }
    const [row] = id
      ? await this.db.update(orgUnits).set({ name: input.name, kind: input.kind }).where(scoped(ctx, orgUnits, eq(orgUnits.id, id))).returning()
      : await this.db.insert(orgUnits).values({ tenantId: ctx.tenantId, parentId: input.parentId ?? null, name: input.name, kind: input.kind, sortOrder: 999 }).returning();
    if (!row) throw Errors.notFound('واحد');
    await audit(this.db, { tenantId: ctx.tenantId, actorId: ctx.userId, action: id ? 'unit.update' : 'unit.create', entity: 'org_units', entityId: row.id, after: input, ip: ctx.ip });
    return row;
  }

  async removeUnit(ctx: TenantContext, id: string) {
    requirePermission(ctx, 'org.manage');
    const [child] = await this.db.select({ id: orgUnits.id }).from(orgUnits).where(scoped(ctx, orgUnits, eq(orgUnits.parentId, id))).limit(1);
    if (child) throw Errors.validation('ابتدا زیرمجموعه‌های این واحد را حذف کنید');
    const [r] = await this.db.update(orgUnits).set({ deletedAt: new Date() }).where(scoped(ctx, orgUnits, eq(orgUnits.id, id))).returning();
    if (!r) throw Errors.notFound('واحد');
    await audit(this.db, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'unit.delete', entity: 'org_units', entityId: id, ip: ctx.ip });
  }

  /** نمایش نام رشته‌ها برای فراخوان‌ها. */
  async programNames(ctx: TenantContext, ids: string[]) {
    if (!ids.length) return new Map<string, { name: string; degree: string }>();
    const rows = await this.db.select().from(programs).where(and(eq(programs.tenantId, ctx.tenantId), inArray(programs.id, ids)));
    return new Map(rows.map((r) => [r.id, { name: r.name, degree: r.degree }]));
  }
}
