import { Check, X } from 'lucide-react';
import type { ApplicationStatus } from '@nezarat/shared';
import { cn } from '../../lib/format';

const STEPS = ['ارسال درخواست', 'بررسی اولیه', 'ارزیابی تخصصی', 'تصمیم نهایی'];
const INDEX: Record<ApplicationStatus, number> = {
  draft: 0, submitted: 1, screening: 1, incomplete: 1, graduate_review: 2, committee_review: 2, interview: 2,
  scored: 3, selection_review: 3, accepted: 4, rejected: 4, reserve: 4, withdrawn: -1,
};

/** نوار پیشرفت ساده برای متقاضی؛ جزئیات داخلی مراحل (کمیته، تحصیلات تکمیلی، گزینش) در یک گام «ارزیابی» خلاصه می‌شود. */
export function ProgressStepper({ status }: { status: ApplicationStatus }) {
  const current = INDEX[status];
  if (current < 0) return null;
  const failed = status === 'rejected';
  return (
    <ol className="mb-5 grid grid-cols-4 gap-1 rounded-xl border bg-card p-3 sm:p-4">
      {STEPS.map((label, i) => {
        const done = i < current; const active = i === current;
        return (
          <li key={label} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
            <span className={cn('flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ring-1 ring-inset',
              done ? (failed && i === 3 ? 'bg-destructive text-destructive-foreground ring-destructive' : 'bg-primary text-primary-foreground ring-primary')
                : active ? 'bg-primary/10 text-primary ring-primary' : 'bg-muted text-muted-foreground ring-border')}>
              {done ? (failed && i === 3 ? <X className="h-4 w-4" /> : <Check className="h-4 w-4" />) : i + 1}
            </span>
            <span className={cn('text-[11px] leading-tight sm:text-xs', active ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
