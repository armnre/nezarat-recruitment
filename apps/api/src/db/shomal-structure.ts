import { and, eq, isNull } from 'drizzle-orm';
import type { Db } from './client.js';
import { departments, faculties, orgUnits, programs, tenants } from './schema.js';

/**
 * ساختار رسمی دانشگاه شمال (برگرفته از shomal.ac.ir و نمودار سازمانی):
 * دانشکده ← گروه آموزشی ← رشته‌ها (با مقطع).
 * کلید مقطع‌ها در @nezarat/shared → DEGREE_LABELS تعریف شده است.
 */
type P = [name: string, degree: string];
type Dept = { name: string; programs: P[] };
type Fac = { name: string; departments: Dept[] };

export const SHOMAL_FACULTIES: Fac[] = [
  {
    name: 'دانشکده فنی و مهندسی',
    departments: [
      { name: 'گروه آموزشی علوم پایه', programs: [] },
      { name: 'گروه آموزشی مهندسی عمران', programs: [['مهندسی عمران (حمل‌ونقل)', 'phd'], ['مهندسی عمران', 'masters'], ['مهندسی عمران', 'bachelor'], ['عمران', 'bachelor_professional']] },
      { name: 'گروه آموزشی مهندسی معماری', programs: [['مهندسی معماری', 'masters'], ['مهندسی معماری', 'bachelor'], ['معماری داخلی', 'bachelor'], ['مهندسی شهرسازی', 'bachelor'], ['معماری', 'bachelor_professional']] },
      { name: 'گروه آموزشی مهندسی کامپیوتر', programs: [['مهندسی و علم کامپیوتر', 'masters'], ['مهندسی کامپیوتر', 'bachelor'], ['کامپیوتر نرم‌افزار', 'bachelor_professional']] },
      { name: 'گروه آموزشی مهندسی برق و مهندسی پزشکی', programs: [['مهندسی برق', 'masters'], ['مهندسی پزشکی', 'masters'], ['مهندسی برق', 'bachelor'], ['مهندسی پزشکی', 'bachelor'], ['الکترونیک کاربردی', 'bachelor_professional'], ['برق قدرت', 'bachelor_professional']] },
      { name: 'گروه آموزشی مهندسی مکانیک', programs: [['مهندسی مکاترونیک', 'masters'], ['مهندسی مکانیک', 'bachelor']] },
      { name: 'گروه آموزشی مهندسی شیمی', programs: [['مهندسی شیمی', 'masters'], ['مهندسی شیمی', 'bachelor']] },
      { name: 'گروه آموزشی مهندسی صنایع', programs: [['مهندسی صنایع', 'masters'], ['مهندسی صنایع و سیستم‌ها', 'bachelor']] },
      { name: 'گروه آموزشی مهندسی نقشه‌برداری', programs: [['مهندسی نقشه‌برداری', 'bachelor']] },
      { name: 'گروه آموزشی مهندسی محیط زیست', programs: [['علوم و مهندسی محیط زیست', 'bachelor']] },
    ],
  },
  {
    name: 'دانشکده علوم انسانی و اجتماعی',
    departments: [
      { name: 'گروه آموزشی حسابداری', programs: [['حسابداری', 'masters'], ['حسابرسی', 'masters'], ['حسابداری قضایی', 'masters'], ['حسابداری', 'bachelor'], ['حسابداری', 'associate_bachelor_discontinuous']] },
      { name: 'گروه آموزشی حقوق - کارشناسی', programs: [['حقوق', 'bachelor'], ['علوم قضایی', 'bachelor']] },
      { name: 'گروه آموزشی حقوق - تحصیلات تکمیلی', programs: [['حقوق بین‌الملل', 'masters'], ['حقوق خصوصی', 'masters'], ['حقوق عمومی', 'masters'], ['حقوق کیفری و جرم‌شناسی', 'masters']] },
      { name: 'گروه آموزشی مدیریت', programs: [['مدیریت دولتی', 'masters'], ['مدیریت صنعتی', 'masters'], ['مدیریت کسب‌وکار', 'masters'], ['مدیریت بازرگانی', 'bachelor'], ['مدیریت دولتی', 'bachelor'], ['مدیریت صنعتی', 'bachelor'], ['مدیریت مالی', 'bachelor']] },
      { name: 'گروه آموزشی روانشناسی', programs: [['روانشناسی', 'bachelor']] },
      { name: 'گروه آموزشی علوم تربیتی', programs: [['علوم تربیتی', 'bachelor']] },
      { name: 'گروه آموزشی عمومی و معارف اسلامی', programs: [] },
    ],
  },
  {
    name: 'دانشکده علوم ورزشی',
    departments: [
      { name: 'گروه آموزشی علوم ورزشی', programs: [['مدیریت ورزشی', 'phd'], ['آسیب‌شناسی ورزشی و تمرینات اصلاحی', 'masters'], ['فیزیولوژی ورزشی', 'masters'], ['مدیریت ورزشی', 'masters'], ['علوم ورزشی', 'bachelor_both'], ['تربیت بدنی', 'associate']] },
    ],
  },
];

/** نمودار سازمانی؛ گره‌هایی که `faculty` دارند به دانشکدهٔ هم‌نام و گروه‌هایش متصل می‌شوند. */
type U = { name: string; kind: string; faculty?: string; extra?: string[]; children?: U[] };
const office = (name: string): U => ({ name, kind: 'office' });
export const SHOMAL_CHART: U = {
  name: 'ریاست دانشگاه شمال', kind: 'presidency', children: [
    office('مدیریت دفتر حوزه ریاست دانشگاه'), office('مدیریت حراست'), office('مدیریت روابط عمومی'), office('مدیریت دفتر حقوقی'),
    office('هیئت اجرایی جذب هیئت علمی'), office('مدیریت دفتر همکاری‌های علمی بین‌المللی'), office('مشاوران'),
    office('دفتر همکاری‌های دانشگاه شمال و کمیسیون ملی یونسکو'), office('اعضای هیئت علمی'),
    { name: 'معاونت توسعه منابع و پشتیبانی', kind: 'deputy', children: [
      office('اداره کارگزینی و رفاه'), office('مدیریت امور اداری و پشتیبانی'), office('مدیریت امور مالی'), office('مدیریت توسعه و توانمندسازی منابع انسانی'),
    ] },
    { name: 'معاونت آموزشی و تحصیلات تکمیلی', kind: 'deputy', children: [
      office('دفتر نظارت، سنجش و گسترش آموزش عالی و امور استادان'), office('مدیریت تحصیلات تکمیلی'), office('مدیریت اداره امور آموزشی'),
      { name: 'ریاست دانشکده فنی و مهندسی', kind: 'faculty', faculty: 'دانشکده فنی و مهندسی', extra: ['مدیریت آزمایشگاه‌ها و کارگاه‌ها'] },
      { name: 'ریاست دانشکده علوم انسانی و اجتماعی', kind: 'faculty', faculty: 'دانشکده علوم انسانی و اجتماعی' },
      { name: 'ریاست دانشکده علوم ورزشی', kind: 'faculty', faculty: 'دانشکده علوم ورزشی' },
    ] },
    { name: 'معاونت پژوهش، فناوری و نوآوری', kind: 'deputy', children: [
      office('مدیریت پژوهش، فناوری و نوآوری'), office('مدیریت دفتر ارتباط با صنعت و جامعه'), office('مدیریت کتابخانه و اسناد و کتابخانه دیجیتال'),
      office('مدیریت فناوری اطلاعات'), office('مدیریت آزمون‌های بین‌المللی و پژوهش'), office('مرکز آموزش‌های عالی آزاد و حرفه‌ای'), office('مرکز نشر و گرافیک'),
    ] },
    { name: 'معاونت دانشجویی و فرهنگی', kind: 'deputy', children: [
      office('مدیریت امور فرهنگی'), office('مدیریت امور دانشجویی'), office('دبیرخانه کمیسیون موارد خاص'), office('مدیریت امور رفاه و تسهیلات دانشجویی'),
      office('مدیریت امور تربیت بدنی'), office('دبیرخانه کمیته انضباطی دانشجویان'),
    ] },
  ],
};

/**
 * idempotent: دانشکده، گروه و رشته را بر اساس نام پیدا یا ایجاد می‌کند؛
 * نمودار سازمانی فقط وقتی ساخته می‌شود که دانشگاه هنوز هیچ واحدی نداشته باشد.
 */
export async function seedShomalStructure(db: Db, tenantSlug = 'shomal') {
  const [tenant] = await db.select().from(tenants).where(eq(tenants.slug, tenantSlug)).limit(1);
  if (!tenant) throw new Error(`tenant «${tenantSlug}» یافت نشد؛ ابتدا seed-base را اجرا کنید`);
  const tenantId = tenant.id;
  const facIds = new Map<string, string>();
  const deptIds = new Map<string, string[]>();
  let created = 0;

  for (const f of SHOMAL_FACULTIES) {
    let [fac] = await db.select().from(faculties).where(and(eq(faculties.tenantId, tenantId), eq(faculties.name, f.name), isNull(faculties.deletedAt))).limit(1);
    if (!fac) { [fac] = await db.insert(faculties).values({ tenantId, name: f.name }).returning(); created++; }
    facIds.set(f.name, fac.id);
    const ids: string[] = [];
    for (const d of f.departments) {
      let [dep] = await db.select().from(departments).where(and(eq(departments.tenantId, tenantId), eq(departments.facultyId, fac.id), eq(departments.name, d.name), isNull(departments.deletedAt))).limit(1);
      if (!dep) { [dep] = await db.insert(departments).values({ tenantId, facultyId: fac.id, name: d.name }).returning(); created++; }
      ids.push(dep.id);
      for (const [i, [name, degree]] of d.programs.entries()) {
        const [p] = await db.select({ id: programs.id }).from(programs)
          .where(and(eq(programs.tenantId, tenantId), eq(programs.departmentId, dep.id), eq(programs.name, name), eq(programs.degree, degree), isNull(programs.deletedAt))).limit(1);
        if (!p) { await db.insert(programs).values({ tenantId, departmentId: dep.id, name, degree, sortOrder: i }); created++; }
      }
    }
    deptIds.set(f.name, ids);
  }

  const [anyUnit] = await db.select({ id: orgUnits.id }).from(orgUnits).where(and(eq(orgUnits.tenantId, tenantId), isNull(orgUnits.deletedAt))).limit(1);
  if (!anyUnit) {
    const insert = async (u: U, parentId: string | null, sortOrder: number) => {
      const facultyId = u.faculty ? facIds.get(u.faculty) ?? null : null;
      const [row] = await db.insert(orgUnits).values({ tenantId, parentId, name: u.name, kind: u.kind, facultyId, sortOrder }).returning();
      created++;
      let i = 0;
      for (const e of u.extra ?? []) await db.insert(orgUnits).values({ tenantId, parentId: row.id, name: e, kind: 'office', sortOrder: i++ });
      if (u.faculty) {
        const fac = SHOMAL_FACULTIES.find((f) => f.name === u.faculty)!;
        const ids = deptIds.get(u.faculty) ?? [];
        for (const [j, d] of fac.departments.entries()) {
          await db.insert(orgUnits).values({ tenantId, parentId: row.id, name: d.name, kind: 'department', facultyId, departmentId: ids[j], sortOrder: i + j });
        }
      }
      for (const [j, c] of (u.children ?? []).entries()) await insert(c, row.id, j);
    };
    await insert(SHOMAL_CHART, null, 0);
  }
  return { created };
}
