import { and, desc, eq } from 'drizzle-orm';
import type { Db } from '../../db/client.js';
import { appeals, applications, applicationStatusHistory, calls, users } from '../../db/schema.js';
import { requirePermission, scoped, type TenantContext } from '../../lib/tenant.js';
import { Errors } from '../../lib/errors.js';
import { audit } from '../../lib/audit.js';
import { enqueue } from '../../lib/queue.js';
import { notifyRoles, notifyUser } from '../../lib/notify.js';
import type { ApplicationService } from '../applications/service.js';

/** مهلت ثبت اعتراض پس از اعلام نتیجه (روز). */
export const APPEAL_WINDOW_DAYS = 20;

export class AppealService {
  constructor(private db: Db, private apps: ApplicationService) {}

  async forApplication(ctx: TenantContext, applicationId: string) {
    const app = await this.apps.get(ctx, applicationId);
    const [a] = await this.db.select().from(appeals).where(and(eq(appeals.tenantId, ctx.tenantId), eq(appeals.applicationId, applicationId)));
    const decidedAt = app.status === 'rejected' ? await this.rejectedAt(ctx, applicationId) : null;
    const deadline = decidedAt ? new Date(decidedAt.getTime() + APPEAL_WINDOW_DAYS * 86400000) : null;
    return { appeal: a ?? null, canAppeal: !a && app.applicantId === ctx.userId && !!deadline && deadline > new Date(), deadline };
  }

  private async rejectedAt(ctx: TenantContext, applicationId: string) {
    const [h] = await this.db.select({ at: applicationStatusHistory.createdAt }).from(applicationStatusHistory)
      .where(and(eq(applicationStatusHistory.tenantId, ctx.tenantId), eq(applicationStatusHistory.applicationId, applicationId), eq(applicationStatusHistory.toStatus, 'rejected')))
      .orderBy(desc(applicationStatusHistory.createdAt)).limit(1);
    return h?.at ?? null;
  }

  async file(ctx: TenantContext, applicationId: string, body: string) {
    const info = await this.forApplication(ctx, applicationId);
    if (info.appeal) throw Errors.conflict('برای این پرونده قبلاً اعتراض ثبت شده است');
    if (!info.canAppeal) throw Errors.validation(`ثبت اعتراض فقط تا ${APPEAL_WINDOW_DAYS} روز پس از اعلام نتیجهٔ ردّ پرونده ممکن است`);
    return this.db.transaction(async (tx) => {
      const [row] = await tx.insert(appeals).values({ tenantId: ctx.tenantId, applicationId, applicantId: ctx.userId, body }).returning();
      await audit(tx, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'appeal.file', entity: 'appeals', entityId: row.id, after: { applicationId }, ip: ctx.ip });
      await notifyRoles(tx, ctx.tenantId, ['university_admin'], 'اعتراض جدید ثبت شد', 'یک متقاضی به نتیجهٔ پرونده‌اش اعتراض کرده است؛ از بخش «اعتراض‌ها» رسیدگی کنید.');
      return row;
    });
  }

  list(ctx: TenantContext) {
    requirePermission(ctx, 'appeals.manage');
    return this.db.select({
      id: appeals.id, applicationId: appeals.applicationId, body: appeals.body, status: appeals.status, response: appeals.response,
      createdAt: appeals.createdAt, respondedAt: appeals.respondedAt, applicantName: users.fullName, callTitle: calls.title,
    }).from(appeals).innerJoin(applications, eq(applications.id, appeals.applicationId)).innerJoin(calls, eq(calls.id, applications.callId))
      .innerJoin(users, eq(users.id, appeals.applicantId)).where(scoped(ctx, appeals)).orderBy(desc(appeals.createdAt));
  }

  /** پذیرش اعتراض پرونده را برای بازبینی به کمیته برمی‌گرداند. */
  async decide(ctx: TenantContext, id: string, decision: 'accepted' | 'rejected', response: string) {
    requirePermission(ctx, 'appeals.manage');
    const [a] = await this.db.select().from(appeals).where(scoped(ctx, appeals, eq(appeals.id, id)));
    if (!a) throw Errors.notFound('اعتراض');
    if (a.status !== 'open') throw Errors.conflict('این اعتراض قبلاً بررسی شده است');
    return this.db.transaction(async (tx) => {
      const [updated] = await tx.update(appeals).set({ status: decision, response, respondedBy: ctx.userId, respondedAt: new Date() })
        .where(and(eq(appeals.id, id), eq(appeals.status, 'open'))).returning();
      if (!updated) throw Errors.conflict('این اعتراض قبلاً بررسی شده است');
      if (decision === 'accepted') {
        const [app] = await tx.update(applications).set({ status: 'committee_review', decisionNote: response })
          .where(and(eq(applications.id, a.applicationId), eq(applications.tenantId, ctx.tenantId), eq(applications.status, 'rejected'))).returning();
        if (!app) throw Errors.conflict('وضعیت پرونده تغییر کرده است');
        await tx.insert(applicationStatusHistory).values({ tenantId: ctx.tenantId, applicationId: a.applicationId, fromStatus: 'rejected', toStatus: 'committee_review', changedBy: ctx.userId, note: `پذیرش اعتراض: ${response}` });
      }
      await audit(tx, { tenantId: ctx.tenantId, actorId: ctx.userId, action: 'appeal.decide', entity: 'appeals', entityId: id, before: { status: 'open' }, after: { status: decision, response }, ip: ctx.ip });
      const [u] = await tx.select({ mobile: users.mobile, email: users.email }).from(users).where(eq(users.id, a.applicantId));
      const payload = { userId: a.applicantId, templateKey: 'appeal.decided', params: { decisionLabel: decision === 'accepted' ? 'پذیرفته شد و پرونده برای بازبینی ارجاع شد' : 'بررسی و رد شد' } };
      if (u?.mobile) await enqueue(tx, 'sms.notify', { ...payload, mobile: u.mobile }, { tenantId: ctx.tenantId });
      if (u?.email) await enqueue(tx, 'email.send', { ...payload, to: u.email }, { tenantId: ctx.tenantId });
      await notifyUser(tx, ctx.tenantId, a.applicantId, 'نتیجهٔ بررسی اعتراض', `اعتراض شما ${payload.params.decisionLabel}. پاسخ: ${response}`);
      return updated;
    });
  }
}
