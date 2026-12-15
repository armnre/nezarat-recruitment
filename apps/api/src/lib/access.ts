import { and, eq, inArray, isNull, or } from 'drizzle-orm';
import type { Db } from '../db/client.js';
import { calls, committeeAssignments, committeeMembers, departments, staffScopes } from '../db/schema.js';
import type { TenantContext } from './tenant.js';

/** Is the caller an active committee member assigned to this application (same tenant)? */
export async function isAssignedTo(db: Db, ctx: TenantContext, applicationId: string) {
  if (!ctx.permissions.includes('applications.view_assigned')) return false;
  const [a] = await db.select({ id: committeeAssignments.id }).from(committeeAssignments)
    .innerJoin(committeeMembers, eq(committeeMembers.id, committeeAssignments.memberId))
    .where(and(eq(committeeAssignments.tenantId, ctx.tenantId), eq(committeeAssignments.applicationId, applicationId),
      eq(committeeMembers.userId, ctx.userId), eq(committeeMembers.active, true))).limit(1);
  return !!a;
}

/** گروه‌های آموزشی در محدودهٔ رئیس دانشکده / مدیر گروه (همهٔ گروه‌های دانشکده + گروه‌های صریح). */
export async function scopedDepartmentIds(db: Db, ctx: TenantContext): Promise<string[]> {
  if (!ctx.permissions.includes('applications.view_scoped')) return [];
  const scopes = await db.select().from(staffScopes).where(and(eq(staffScopes.tenantId, ctx.tenantId), eq(staffScopes.userId, ctx.userId)));
  const facultyIds = scopes.map((s) => s.facultyId).filter((x): x is string => !!x);
  const direct = scopes.map((s) => s.departmentId).filter((x): x is string => !!x);
  if (!facultyIds.length) return direct;
  const rows = await db.select({ id: departments.id }).from(departments)
    .where(and(eq(departments.tenantId, ctx.tenantId), isNull(departments.deletedAt), or(inArray(departments.facultyId, facultyIds))));
  return [...new Set([...direct, ...rows.map((r) => r.id)])];
}

/** Owner, tenant-wide staff, scoped faculty/department heads, or an assigned reviewer. */
export async function canViewApplication(db: Db, ctx: TenantContext, app: { id: string; applicantId: string }) {
  if (app.applicantId === ctx.userId || ctx.permissions.includes('applications.view_all')) return true;
  if (ctx.permissions.includes('evaluations.finalize')) return true;
  if (ctx.permissions.includes('applications.view_scoped') && 'callId' in app) {
    const ids = await scopedDepartmentIds(db, ctx);
    const [c] = await db.select({ d: calls.departmentId }).from(calls).where(eq(calls.id, (app as { callId: string }).callId)).limit(1);
    if (c?.d && ids.includes(c.d)) return true;
  }
  return isAssignedTo(db, ctx, app.id);
}
