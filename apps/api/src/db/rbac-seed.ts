import { sql } from 'drizzle-orm';
import type { Db } from './client.js';
import { permissions, rolePermissions, roles, tenants } from './schema.js';

export const ROLES = {
  applicant: 'متقاضی',
  committee_member: 'عضو کمیته',
  committee_chair: 'رئیس کمیته',
  university_admin: 'مدیر دانشگاه',
  super_admin: 'مدیر ارشد سامانه',
  graduate_studies: 'تحصیلات تکمیلی',
  selection_core: 'هستهٔ گزینش',
  supervisor: 'ناظر',
  academic_deputy: 'معاون آموزشی و تحصیلات تکمیلی',
  recruitment_board: 'هیئت اجرایی جذب',
  faculty_dean: 'رئیس دانشکده',
  department_head: 'مدیر گروه آموزشی',
} as const;

export const PERMISSIONS: Record<string, string> = {
  'profile.own': 'مدیریت پرونده شخصی',
  'applications.own': 'ارسال و پیگیری درخواست',
  'applications.view_assigned': 'مشاهده پرونده‌های تخصیص‌یافته',
  'applications.view_all': 'مشاهده همه پرونده‌ها',
  'applications.change_status': 'تغییر وضعیت پرونده',
  'evaluations.score': 'امتیازدهی',
  'evaluations.finalize': 'تصمیم نهایی کمیته',
  'calls.manage': 'مدیریت فراخوان‌ها',
  'org.manage': 'مدیریت ساختار سازمانی',
  'members.manage': 'مدیریت اعضای کمیته',
  'templates.manage': 'مدیریت قالب پیام‌ها',
  'reports.export': 'خروجی گزارش',
  'platform.manage': 'مدیریت پلتفرم',
  'stage.graduate': 'تأیید مرحلهٔ تحصیلات تکمیلی',
  'stage.selection': 'تأیید مرحلهٔ هستهٔ گزینش',
  'audit.view': 'مشاهدهٔ رویدادنگار و نظارت',
  'appeals.manage': 'رسیدگی به اعتراض متقاضیان',
  'applications.view_scoped': 'مشاهدهٔ پرونده‌های دانشکده/گروه خود',
};

const MATRIX: Record<keyof typeof ROLES, string[]> = {
  applicant: ['profile.own', 'applications.own'],
  committee_member: ['applications.view_assigned', 'evaluations.score'],
  committee_chair: ['applications.view_assigned', 'evaluations.score', 'evaluations.finalize', 'applications.change_status'],
  university_admin: ['applications.view_all', 'applications.change_status', 'calls.manage', 'org.manage', 'members.manage', 'templates.manage', 'reports.export', 'evaluations.finalize', 'stage.graduate', 'stage.selection', 'audit.view', 'appeals.manage'],
  graduate_studies: ['applications.view_all', 'stage.graduate'],
  selection_core: ['applications.view_all', 'stage.selection'],
  supervisor: ['applications.view_all', 'reports.export', 'audit.view'],
  academic_deputy: ['applications.view_all', 'stage.graduate', 'reports.export', 'audit.view'],
  recruitment_board: ['applications.view_all', 'stage.selection', 'reports.export', 'audit.view'],
  faculty_dean: ['applications.view_scoped'],
  department_head: ['applications.view_scoped'],
  // مدیر ارشد = مدیر پلتفرم + همهٔ اختیارات مدیر دانشگاه
  super_admin: Object.keys(PERMISSIONS).filter((p) => p !== 'profile.own' && p !== 'applications.own' && p !== 'applications.view_scoped'),
};

export const ROLE_PERMISSIONS = MATRIX;

/** idempotent: نقش‌ها، مجوزها و نخستین tenant (دانشگاه شمال). */
export async function seedRbac(db: Db) {
  await db.insert(roles).values(Object.entries(ROLES).map(([key, title]) => ({ key, title }))).onConflictDoNothing();
  await db.insert(permissions).values(Object.entries(PERMISSIONS).map(([key, title]) => ({ key, title }))).onConflictDoNothing();
  const r = await db.select().from(roles);
  const p = await db.select().from(permissions);
  const rows = Object.entries(MATRIX).flatMap(([role, perms]) =>
    perms.map((perm) => ({ roleId: r.find((x) => x.key === role)!.id, permissionId: p.find((x) => x.key === perm)!.id })));
  await db.insert(rolePermissions).values(rows).onConflictDoNothing();
  await db.insert(tenants).values({ slug: 'shomal', name: 'دانشگاه شمال' }).onConflictDoNothing({ target: tenants.slug });
  await db.execute(sql`select 1`);
}
