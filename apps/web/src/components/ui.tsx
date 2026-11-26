import { forwardRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type HTMLAttributes, type LabelHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Loader2, Search, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn, fa } from '../lib/format';

type Variant = 'default' | 'outline' | 'ghost' | 'destructive' | 'secondary' | 'accent';
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' | 'icon'; loading?: boolean };
const variants: Record<Variant, string> = {
  default: 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 active:bg-primary',
  secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
  accent: 'bg-accent text-accent-foreground shadow-sm hover:bg-accent/90',
  outline: 'border border-input bg-card text-foreground shadow-sm hover:bg-muted hover:border-foreground/20',
  ghost: 'text-foreground/80 hover:bg-muted hover:text-foreground',
  destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90',
};
const sizes = { sm: 'h-8 px-3 text-[13px] gap-1.5', md: 'h-10 px-4 text-sm gap-2', lg: 'h-12 px-6 text-[15px] gap-2', icon: 'h-9 w-9' };
const btnBase = 'inline-flex select-none items-center justify-center whitespace-nowrap rounded-lg font-medium transition-all duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50';

export const Button = forwardRef<HTMLButtonElement, BtnProps>(({ className, variant = 'default', size = 'md', loading, disabled, children, ...p }, ref) => (
  <button ref={ref} disabled={disabled || loading} className={cn(btnBase, variants[variant], sizes[size], className)} {...p}>
    {loading && <Loader2 className="h-4 w-4 animate-spin" />}
    {children}
  </button>
));

export function LinkButton({ to, children, variant = 'default', size = 'md', className }: { to: string; children: React.ReactNode; variant?: Variant; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  return <Link to={to} className={cn(btnBase, variants[variant], sizes[size], className)}>{children}</Link>;
}

const field = 'flex w-full rounded-lg border border-input bg-card px-3 text-sm shadow-sm transition-colors placeholder:text-muted-foreground/70 hover:border-foreground/25 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-70 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive/15';
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(({ className, ...p }, ref) => (
  <input ref={ref} className={cn(field, 'h-10', className)} {...p} />
));
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...p }, ref) => (
  <textarea ref={ref} className={cn(field, 'min-h-[96px] py-2.5 leading-7', className)} {...p} />
));
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(({ className, ...p }, ref) => (
  <select ref={ref} className={cn(field, 'h-10 cursor-pointer appearance-none bg-[length:16px] bg-[left_0.6rem_center] bg-no-repeat pl-8', className)}
    style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236b7c86' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...p} />
));
export const Label = (p: LabelHTMLAttributes<HTMLLabelElement>) => <label {...p} className={cn('text-[13px] font-medium text-foreground/90', p.className)} />;

export function Field({ label, error, children, hint, required }: { label: string; error?: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  const clean = label.replace(/\s*\*$/, '');
  const req = required ?? label.trim().endsWith('*');
  return (
    <div className="space-y-1.5">
      <Label>{clean}{req && <span className="mr-0.5 text-destructive">*</span>}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder = 'جستجو', className }: { value: string; onChange: (v: string) => void; placeholder?: string; className?: string }) {
  return (
    <div className={cn('relative w-full sm:w-72', className)}>
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input className="pr-9" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

export const Card = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn('rounded-xl border bg-card text-card-foreground shadow-card', className)} {...p} />;
export const CardHeader = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...p} />;
export const CardTitle = ({ className, ...p }: HTMLAttributes<HTMLHeadingElement>) => <h3 className={cn('text-[15px] font-bold', className)} {...p} />;
export const CardContent = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn('p-5 pt-0', className)} {...p} />;

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-pulse rounded-lg bg-muted', className)} />;

export function Alert({ tone = 'info', children, className }: { tone?: 'info' | 'error' | 'success' | 'warning'; children: React.ReactNode; className?: string }) {
  const t = {
    info: 'border-info/20 bg-info/5 text-info',
    error: 'border-destructive/20 bg-destructive/5 text-destructive',
    success: 'border-success/20 bg-success/5 text-success',
    warning: 'border-warning/25 bg-warning/5 text-warning',
  }[tone];
  return <div role={tone === 'error' ? 'alert' : 'status'} className={cn('animate-fade rounded-lg border px-4 py-3 text-sm leading-7', t, className)}>{children}</div>;
}

export function Badge({ tone = 'muted', children, className }: { tone?: 'muted' | 'primary' | 'success' | 'warning' | 'destructive' | 'accent'; children: React.ReactNode; className?: string }) {
  const t = { muted: 'bg-muted text-muted-foreground ring-border', primary: 'bg-primary/10 text-primary ring-primary/15', success: 'bg-success/10 text-success ring-success/20', warning: 'bg-warning/10 text-warning ring-warning/20', destructive: 'bg-destructive/10 text-destructive ring-destructive/15', accent: 'bg-accent/15 text-accent-foreground ring-accent/25' }[tone];
  return <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset', t, className)}>{children}</span>;
}

export function PageTitle({ title, sub, action, back }: { title: string; sub?: string; action?: React.ReactNode; back?: { to: string; label: string } }) {
  return (
    <div className="mb-7 animate-in">
      {back && <Link to={back.to} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-primary"><ChevronRight className="h-4 w-4" />{back.label}</Link>}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0"><h1 className="text-2xl font-bold tracking-tight sm:text-[26px]">{title}</h1>{sub && <p className="mt-1.5 max-w-2xl text-sm leading-7 text-muted-foreground">{sub}</p>}</div>
        {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action }: { icon?: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary"><Icon className="h-7 w-7" /></div>
      <div><p className="font-medium">{title}</p>{description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}</div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, tone = 'primary', hint }: { label: string; value: number | string; icon?: LucideIcon; tone?: 'primary' | 'accent' | 'success' | 'warning' | 'destructive'; hint?: string }) {
  const t = { primary: 'bg-primary/10 text-primary', accent: 'bg-accent/15 text-accent-foreground', success: 'bg-success/10 text-success', warning: 'bg-warning/10 text-warning', destructive: 'bg-destructive/10 text-destructive' }[tone];
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><div className="text-xs font-medium text-muted-foreground">{label}</div><div className="mt-2 text-2xl font-bold tabular-nums sm:text-[28px]">{typeof value === 'number' ? fa(value) : value}</div>{hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}</div>
        {Icon && <div className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', t)}><Icon className="h-5 w-5" /></div>}
      </div>
    </Card>
  );
}

export function Segmented<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, React.ReactNode])[]; className?: string }) {
  return (
    <div role="tablist" className={cn('inline-flex rounded-lg border bg-muted/60 p-1 text-sm', className)}>
      {options.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={value === k} type="button" onClick={() => onChange(k)}
          className={cn('inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 transition-all', value === k ? 'bg-card font-medium text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>{l}</button>
      ))}
    </div>
  );
}

export function Pager({ page, total, per, onChange, count }: { page: number; total?: number; per: number; onChange: (p: number) => void; count?: number }) {
  const pages = total != null ? Math.max(1, Math.ceil(total / per)) : undefined;
  const hasNext = pages != null ? page + 1 < pages : (count ?? 0) >= per;
  if (!page && !hasNext) return null;
  return (
    <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
      <span className="text-muted-foreground">{total != null ? `${fa(total)} مورد · صفحهٔ ${fa(page + 1)} از ${fa(pages!)}` : `صفحهٔ ${fa(page + 1)}`}</span>
      <div className="flex gap-1">
        <Button size="sm" variant="outline" disabled={!page} onClick={() => onChange(page - 1)}><ChevronRight className="h-4 w-4" />قبلی</Button>
        <Button size="sm" variant="outline" disabled={!hasNext} onClick={() => onChange(page + 1)}>بعدی<ChevronLeft className="h-4 w-4" /></Button>
      </div>
    </div>
  );
}

export function Avatar({ name, className }: { name?: string | null; className?: string }) {
  const init = (name ?? '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('‌') || '؟';
  return <span className={cn('inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/20 text-sm font-bold text-accent-foreground', className)}>{init}</span>;
}
