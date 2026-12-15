import { z } from 'zod';
import { mobileSchema } from './auth.js';

export const ALLOWED_MIMES = ['application/pdf', 'image/jpeg', 'image/png'] as const;

export const callInputSchema = z.object({
  title: z.string().trim().min(3, 'عنوان فراخوان را وارد کنید').max(300),
  description: z.string().trim().max(20000).default(''),
  departmentId: z.string().uuid().nullable().optional(),
  programId: z.string().uuid().nullable().optional(),
  opensAt: z.coerce.date({ error: 'تاریخ شروع نامعتبر است' }),
  closesAt: z.coerce.date({ error: 'تاریخ پایان نامعتبر است' }),
  capacity: z.coerce.number().int().min(1).max(10000).nullable().optional(),
  workflow: z.object({ interview: z.boolean(), graduateReview: z.boolean().default(false), selectionReview: z.boolean().default(false), minReviewers: z.coerce.number().int().min(1, 'حداقل یک داور').max(10) }),
  requiredDocuments: z.array(z.object({
    key: z.string().trim().regex(/^[a-z0-9_]{2,40}$/, 'کلید مدرک باید لاتین و بدون فاصله باشد'),
    title: z.string().trim().min(2, 'عنوان مدرک را وارد کنید').max(200),
    mimeTypes: z.array(z.enum(ALLOWED_MIMES)).min(1, 'حداقل یک فرمت مجاز انتخاب کنید'),
    maxSizeMb: z.coerce.number().int().min(1).max(50),
    required: z.boolean(),
  })).max(30),
  criteria: z.array(z.object({
    title: z.string().trim().min(2, 'عنوان معیار را وارد کنید').max(200),
    category: z.string().trim().max(100).nullable().optional(),
    maxScore: z.coerce.number().int().min(1, 'سقف امتیاز باید مثبت باشد').max(1000),
    weight: z.coerce.number().min(0.1).max(100),
  })).max(50),
}).refine((v) => v.closesAt > v.opensAt, { message: 'تاریخ پایان باید بعد از تاریخ شروع باشد', path: ['closesAt'] })
  .refine((v) => new Set(v.requiredDocuments.map((d) => d.key)).size === v.requiredDocuments.length, { message: 'کلید مدارک تکراری است', path: ['requiredDocuments'] });
export type CallInput = z.infer<typeof callInputSchema>;

export const memberInputSchema = z.object({
  mobile: mobileSchema,
  fullName: z.string().trim().min(3, 'نام و نام خانوادگی را وارد کنید').max(120),
  role: z.enum(['committee_member', 'committee_chair']),
  specialization: z.string().trim().max(200).nullable().optional(),
  facultyId: z.string().uuid().nullable().optional(),
});

export const orgInputSchema = z.object({ name: z.string().trim().min(2, 'نام را وارد کنید').max(200), facultyId: z.string().uuid().optional() });

/** مقاطع تحصیلی رشته‌ها (ترتیب نمایش = ترتیب کلیدها). */
export const DEGREE_LABELS = {
  phd: 'دکتری',
  masters: 'کارشناسی ارشد',
  bachelor: 'کارشناسی',
  bachelor_both: 'کارشناسی (پیوسته و ناپیوسته)',
  bachelor_professional: 'کارشناسی ناپیوسته (مهندسی حرفه‌ای)',
  associate_bachelor_discontinuous: 'کاردانی و کارشناسی ناپیوسته',
  associate: 'کاردانی',
} as const;
export type DegreeKey = keyof typeof DEGREE_LABELS;
export const DEGREE_KEYS = Object.keys(DEGREE_LABELS) as [DegreeKey, ...DegreeKey[]];

export const programInputSchema = z.object({
  departmentId: z.string().uuid('گروه آموزشی نامعتبر است'),
  name: z.string().trim().min(2, 'نام رشته را وارد کنید').max(200),
  degree: z.enum(DEGREE_KEYS, { error: 'مقطع را انتخاب کنید' }),
  active: z.boolean().default(true),
});
export type ProgramInput = z.infer<typeof programInputSchema>;

export const ORG_UNIT_KINDS = { presidency: 'ریاست', deputy: 'معاونت', office: 'مدیریت / دفتر', faculty: 'دانشکده', department: 'گروه آموزشی', unit: 'واحد' } as const;
export const orgUnitInputSchema = z.object({
  name: z.string().trim().min(2, 'نام واحد را وارد کنید').max(200),
  parentId: z.string().uuid().nullable().optional(),
  kind: z.enum(Object.keys(ORG_UNIT_KINDS) as [keyof typeof ORG_UNIT_KINDS, ...(keyof typeof ORG_UNIT_KINDS)[]]).default('unit'),
});

/** انتصاب رئیس دانشکده / مدیر گروه. */
export const headInputSchema = z.object({
  kind: z.enum(['faculty', 'department']),
  id: z.string().uuid(),
  mobile: mobileSchema,
  fullName: z.string().trim().min(3, 'نام و نام خانوادگی را وارد کنید').max(120),
});
