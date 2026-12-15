import { and, desc, eq, gte, lte } from 'drizzle-orm';
import { canTransition, STAGE_PERMISSION, STATUS_LABELS_FA, type ApplicationStatus } from '@nezarat/shared';
import type { Db } from '../../db/client.js';
import { applicantProfiles, applications, applicationStatusHistory, callRequiredDocuments, calls, documents, notifications, roles, userRoles, users } from '../../db/schema.js';

/** مسئول هر مرحله؛ با ورود پرونده به مرحله، به این نقش‌ها اطلاع داده می‌شود. */
export const STAGE_REMINDER_DAYS = 3;
const STAGE_OWNERS: Partial<Record<ApplicationStatus, { role: string; title: string }>> = {
  graduate_review: { role: 'graduate_studies', title: 'بررسی تحصیلات تکمیلی' },
  selection_review: { role: 'selection_core', title: 'بررسی هستهٔ گزینش' },
};
import { isNull, inArray, ne } from 'drizzle-orm';
import { requirePermission, scoped, type TenantContext } from '../../lib/tenant.js';
import { AppError, Errors } from '../../lib/errors.js';
import { audit } from '../../lib/audit.js';
import { enqueue } from '../../lib/queue.js';
import { assertApplicantCapacity } from '../../lib/subscription.js';
import { canViewApplication, scopedDepartmentIds } from '../../lib/access.js';
import { or } from 'drizzle-orm';

const invalidTransition = () => new AppError(409, 'INVALID_TRANSITION', 'تغییر وضعیت درخواست‌شده مجاز نیست');
const APPLICANT_MOVES: ApplicationStatus[] = ['submitted', 'withdrawn'];

export class ApplicationService {
  constructor(private db: Db) {}

  /** Applicants see their own; staff with applications.view_all see the whole tenant. */
  async list(ctx: TenantContext) {
    const all = ctx.permissions.includes('applications.view_all');
    const deptIds = all ? [] : await scopedDepartmentIds(this.db, ctx);
    const mine = eq(applications.applicantId, ctx.userId);
    const filter = all ? undefined : deptIds.length ? or(mine, and(inArray(calls.departmentId, deptIds), ne(applications.status, 'draft'))) : mine;
    return this.db.select({
      id: applications.id, callId: applications.callId, applicantId: applications.applicantId, status: applications.status,
      submittedAt: applications.submittedAt, finalScore: applications.finalScore, createdAt: applications.createdAt, updatedAt: applications.updatedAt,
      callTitle: calls.title, callClosesAt: calls.closesAt, applicantName: users.fullName,
    }).from(applications)
      .innerJoin(calls, eq(calls.id, applications.callId))
      .innerJoin(users, eq(users.id, applications.applicantId))
      .where(scoped(ctx, applications, filter))
      .orderBy(desc(applications.createdAt));
  }

  async get(ctx: TenantContext, id: string) {
    const [a] = await this.db.select().from(applications).where(scoped(ctx, applications, eq(applications.id, id))).limit(1);
    if (!a || !(await canViewApplication(this.db, ctx, a))) throw Errors.notFound('درخواست');
    return a;
  }

  async create(ctx: TenantContext, callId: string) {
    requirePermission(ctx, 'applications.own');
    const now = new Date();
    const [call] = await this.db.select().from(calls)
      .where(scoped(ctx, calls, eq(calls.id, callId), eq(calls.status, 'published'), lte(calls.opensAt, now), gte(calls.closesAt, now))).limit(1);
    if (!call) throw Errors.validation('این فراخوان فعال نیست');
    await assertApplicantCapacity(this.db, ctx.tenantId, ctx.userId);
    const [a] = await this.db.insert(applications).values({ tenantId: ctx.tenantId, callId, applicantId: ctx.userId }).onConflictDoNothing().returning();
    if (!a) throw Errors.conflict('قبلاً برای این فراخوان درخواست ثبت کرده‌اید');
    await this.db.insert(applicationStatusHistory).values({ tenantId: ctx.tenantId, applicationId: a.id, toStatus: 'draft', changedBy: ctx.userId });
    return a;
  }

  /** The single entry point for status changes: validate → update (optimistic) → history + audit → notify. */
  async transition(ctx: TenantContext, id: string, to: ApplicationStatus, note?: string, interview?: { at: Date; location: string }) {
    const app = await this.get(ctx, id);
    const isOwner = app.applicantId === ctx.userId;
    if (isOwner && !APPLICANT_MOVES.includes(to)) throw Errors.forbidden();
    if (!isOwner) {
      const stagePerm = STAGE_PERMISSION[app.status];
      const allowed = ctx.permissions.includes('applications.change_status') || (!!stagePerm && ctx.permissions.includes(stagePerm));
      if (!allowed) requirePermission(ctx, 'applications.change_status');
    }

    const [call] = await this.db.select({ workflow: calls.workflow }).from(calls).where(eq(calls.id, app.callId));
    const wf = call?.workflow;
    if (!canTransition(app.status, to, { interview: wf?.interview ?? true, graduateReview: wf?.graduateReview ?? false, selectionReview: wf?.selectionReview ?? false })) throw invalidTransition();

    if (to === 'submitted') await this.assertReadyToSubmit(ctx, app);
    if (to === 'interview' && !interview) throw Errors.validation('زمان و مکان مصاحبه را مشخص کنید');
    if (interview && interview.at.getTime() < Date.now()) throw Errors.validation('زمان مصاحبه باید در آینده باشد');

    return this.db.transaction(async (tx) => {
      const [updated] = await tx.update(applications)
        .set({ status: to, submittedAt: to === 'submitted' ? new Date() : app.submittedAt, decisionNote: note ?? app.decisionNote, ...(to === 'interview' && interview ? { interviewAt: interview.at, interviewLocation: interview.location } : {}) })
        .where(and(eq(applications.id, id), eq(applications.tenantId, ctx.tenantId), eq(applications.status, app.status)))
        .returning();
      if (!updated) throw invalidTransition();
      await tx.insert(applicationStatusHistory).values({ tenantId: ctx.tenantId, applicationId: id, fromStatus: app.status, toStatus: to, changedBy: ctx.userId, note });
      await audit(tx, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'application.status', entity: 'applications', entityId: id, before: { status: app.status }, after: { status: to, note }, ip: ctx.ip });
      const [u] = await tx.select({ mobile: users.mobile, email: users.email }).from(users).where(eq(users.id, app.applicantId));
      const payload = { userId: app.applicantId, templateKey: `status.${to}`, params: { status: to, ...(interview ? { interviewAt: interview.at.toLocaleString('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'full', timeStyle: 'short' }), interviewLocation: interview.location } : {}) } };
      if (u?.mobile) await enqueue(tx, 'sms.notify', { ...payload, mobile: u.mobile }, { tenantId: ctx.tenantId });
      if (u?.email) await enqueue(tx, 'email.send', { ...payload, to: u.email }, { tenantId: ctx.tenantId });
      if (!isOwner) await tx.insert(notifications).values({ tenantId: ctx.tenantId, userId: app.applicantId, channel: 'inapp', title: 'وضعیت پرونده شما تغییر کرد', body: `وضعیت جدید: ${STATUS_LABELS_FA[to]}${to === 'interview' && interview ? ` — مصاحبه در ${interview.location}` : ''}` });
      const owner = STAGE_OWNERS[to];
      if (owner) {
        const staff = await tx.select({ id: users.id, mobile: users.mobile, email: users.email }).from(userRoles)
          .innerJoin(roles, eq(roles.id, userRoles.roleId)).innerJoin(users, eq(users.id, userRoles.userId))
          .where(and(eq(roles.key, owner.role), eq(users.tenantId, ctx.tenantId)));
        for (const s of staff) {
          await tx.insert(notifications).values({ tenantId: ctx.tenantId, userId: s.id, channel: 'inapp', title: `پرونده جدید در مرحلهٔ ${owner.title}`, body: 'یک پرونده منتظر بررسی شماست.' });
          const sp = { userId: s.id, templateKey: 'stage.pending', params: { applicationId: id, stage: owner.title } };
          if (s.mobile) await enqueue(tx, 'sms.notify', { ...sp, mobile: s.mobile }, { tenantId: ctx.tenantId });
          if (s.email) await enqueue(tx, 'email.send', { ...sp, to: s.email }, { tenantId: ctx.tenantId });
          // یادآوری: اگر پرونده پس از STAGE_REMINDER_DAYS هنوز در همین مرحله بود
          if (s.mobile) await enqueue(tx, 'reminder.stage', { ...sp, templateKey: 'stage.overdue', mobile: s.mobile, status: to },
            { tenantId: ctx.tenantId, runAt: new Date(Date.now() + STAGE_REMINDER_DAYS * 86400000) });
        }
      }
      return updated;
    });
  }

  /** Profile steps complete + every required document uploaded + call still open. */
  private async assertReadyToSubmit(ctx: TenantContext, app: { id: string; callId: string; applicantId: string }) {
    const [p] = await this.db.select({ step: applicantProfiles.stepCompleted }).from(applicantProfiles)
      .where(and(eq(applicantProfiles.tenantId, ctx.tenantId), eq(applicantProfiles.userId, app.applicantId)));
    if (!p || p.step < 3) throw Errors.validation('ابتدا همهٔ مراحل پرونده (هویتی، تحصیلی، خانوادگی) را تکمیل کنید');
    const [call] = await this.db.select({ closesAt: calls.closesAt }).from(calls).where(eq(calls.id, app.callId));
    if (!call || call.closesAt < new Date()) throw Errors.validation('مهلت ارسال این فراخوان به پایان رسیده است');
    const required = await this.db.select({ id: callRequiredDocuments.id, title: callRequiredDocuments.title }).from(callRequiredDocuments)
      .where(and(eq(callRequiredDocuments.callId, app.callId), eq(callRequiredDocuments.required, true)));
    if (!required.length) return;
    const uploaded = await this.db.select({ rid: documents.requiredDocumentId }).from(documents)
      .where(and(eq(documents.applicationId, app.id), isNull(documents.deletedAt), inArray(documents.requiredDocumentId, required.map((r) => r.id))));
    const missing = required.filter((r) => !uploaded.some((u) => u.rid === r.id));
    if (missing.length) throw Errors.validation(`مدارک الزامی بارگذاری نشده: ${missing.map((m) => m.title).join('، ')}`);
  }

  async history(ctx: TenantContext, id: string) {
    await this.get(ctx, id);
    return this.db.select().from(applicationStatusHistory)
      .where(and(eq(applicationStatusHistory.tenantId, ctx.tenantId), eq(applicationStatusHistory.applicationId, id)))
      .orderBy(applicationStatusHistory.createdAt);
  }
}
