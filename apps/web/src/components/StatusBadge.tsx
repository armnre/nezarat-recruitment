import type { ApplicationStatus } from '@nezarat/shared';
import { STATUS_LABELS_FA } from '@nezarat/shared';
import { cn } from '../lib/format';

const tone: Record<ApplicationStatus, string> = {
  draft: 'bg-muted text-muted-foreground ring-border',
  submitted: 'bg-info/10 text-info ring-info/20',
  screening: 'bg-info/10 text-info ring-info/20',
  incomplete: 'bg-warning/10 text-warning ring-warning/25',
  graduate_review: 'bg-info/10 text-info ring-info/20',
  selection_review: 'bg-primary/10 text-primary ring-primary/20',
  committee_review: 'bg-accent/15 text-accent-foreground ring-accent/30',
  interview: 'bg-accent/15 text-accent-foreground ring-accent/30',
  scored: 'bg-primary/10 text-primary ring-primary/20',
  accepted: 'bg-success/10 text-success ring-success/25',
  rejected: 'bg-destructive/10 text-destructive ring-destructive/20',
  reserve: 'bg-warning/10 text-warning ring-warning/25',
  withdrawn: 'bg-muted text-muted-foreground ring-border',
};

export function StatusBadge({ status, className }: { status: ApplicationStatus; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', tone[status], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />{STATUS_LABELS_FA[status]}
    </span>
  );
}
