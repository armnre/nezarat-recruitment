import { Check, type LucideIcon } from 'lucide-react';
import { cn } from '../lib/format';

/** گزینه‌های کارتی (جایگزین منوی کشویی برای انتخاب‌های کم‌تعداد). */
export function OptionCards<T extends string>({ value, onChange, options, invalid, cols = 2 }: {
  value?: T | null | ''; onChange: (v: T) => void; options: readonly { value: T; label: string; icon?: LucideIcon; hint?: string }[]; invalid?: boolean; cols?: 2 | 3 | 4;
}) {
  return (
    <div role="radiogroup" className={cn('grid gap-2', { 2: 'grid-cols-2', 3: 'grid-cols-1 min-[400px]:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[cols])}>
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} onClick={() => onChange(o.value)}
            className={cn('relative flex min-h-12 items-center gap-2 rounded-xl border bg-card px-2.5 py-2.5 sm:gap-2.5 sm:px-3 text-right text-sm shadow-sm transition-all hover:border-primary/40',
              on ? 'border-primary bg-primary/[0.06] font-medium text-primary ring-2 ring-primary/15' : invalid ? 'border-destructive' : 'border-input')}>
            {o.icon && <span className={cn('flex h-7 w-7 shrink-0 sm:h-8 sm:w-8 items-center justify-center rounded-lg', on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground')}><o.icon className="h-4 w-4" /></span>}
            <span className="min-w-0 flex-1"><span className="block whitespace-nowrap font-medium">{o.label}</span>{o.hint && <span className="block truncate text-[11px] font-normal text-muted-foreground">{o.hint}</span>}</span>
            <span className={cn('flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors', on ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}>{on && <Check className="h-3 w-3" />}</span>
          </button>
        );
      })}
    </div>
  );
}
