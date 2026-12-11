import { z } from 'zod';

export const APPLICATION_STATUSES = [
  'draft', 'submitted', 'screening', 'incomplete', 'graduate_review', 'committee_review', 'interview', 'scored', 'selection_review', 'accepted', 'rejected', 'reserve', 'withdrawn',
] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

export const STATUS_LABELS_FA: Record<ApplicationStatus, string> = {
  draft: 'پیش‌نویس', submitted: 'ارسال‌شده', screening: 'بررسی اولیه', incomplete: 'نقص مدارک', graduate_review: 'بررسی تحصیلات تکمیلی',
  committee_review: 'بررسی کمیته', interview: 'مصاحبه', scored: 'امتیازدهی‌شده', selection_review: 'بررسی هستهٔ گزینش',
  accepted: 'پذیرفته‌شده', rejected: 'ردشده', reserve: 'ذخیره', withdrawn: 'انصراف',
};

const TRANSITIONS: Record<ApplicationStatus, ApplicationStatus[]> = {
  draft: ['submitted', 'withdrawn'],
  submitted: ['screening', 'withdrawn'],
  screening: ['incomplete', 'graduate_review', 'committee_review', 'rejected', 'withdrawn'],
  incomplete: ['submitted', 'withdrawn'],
  graduate_review: ['committee_review', 'incomplete', 'rejected', 'withdrawn'],
  committee_review: ['interview', 'scored', 'withdrawn'],
  interview: ['scored', 'withdrawn'],
  scored: ['selection_review', 'accepted', 'rejected', 'reserve'],
  selection_review: ['accepted', 'rejected', 'reserve'],
  accepted: [], rejected: [], reserve: ['accepted', 'rejected'], withdrawn: [],
};

/** گردش‌کار هر فراخوان: مراحل اختیاری مصاحبه، تحصیلات تکمیلی و هستهٔ گزینش. */
export interface WorkflowOptions { interview: boolean; graduateReview?: boolean; selectionReview?: boolean }

export function canTransition(from: ApplicationStatus, to: ApplicationStatus, opts: WorkflowOptions = { interview: true }) {
  if (!opts.interview && to === 'interview') return false;
  if (!opts.graduateReview && to === 'graduate_review') return false;
  // وقتی مرحلهٔ تحصیلات تکمیلی فعال است، پرونده نمی‌تواند از آن عبور نکند
  if (opts.graduateReview && from === 'screening' && to === 'committee_review') return false;
  if (!opts.selectionReview && to === 'selection_review') return false;
  if (opts.selectionReview && from === 'scored' && to !== 'selection_review') return false;
  return TRANSITIONS[from].includes(to);
}

/** مجوز مرحله‌ای: چه کسی می‌تواند پرونده را از وضعیت فعلی خارج کند. */
export const STAGE_PERMISSION: Partial<Record<ApplicationStatus, string>> = {
  graduate_review: 'stage.graduate',
  selection_review: 'stage.selection',
};
