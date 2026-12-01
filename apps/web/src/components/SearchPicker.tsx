import { useMemo, useState } from 'react';
import { Check, ChevronDown, MapPin, Plus, Search } from 'lucide-react';
import { toLatinDigits } from '@nezarat/shared';
import { cn } from '../lib/format';
import { Dialog } from './dialog';
import { Input } from './ui';

const norm = (s: string) => toLatinDigits(s).replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s]+/g, '').toLowerCase();

/** فیلد انتخاب با جستجو؛ روی موبایل به‌صورت برگهٔ پایینی باز می‌شود و ورود مقدار دلخواه هم ممکن است. */
export function SearchPicker({ value, onChange, options, placeholder = 'انتخاب کنید', title, invalid, disabled, icon: Icon = MapPin, allowCustom = true }: {
  value?: string | null; onChange: (v: string) => void; options: string[]; placeholder?: string; title: string; invalid?: boolean; disabled?: boolean;
  icon?: typeof MapPin; allowCustom?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => (q ? options.filter((o) => norm(o).includes(norm(q))) : options), [q, options]);
  const pick = (v: string) => { onChange(v); setOpen(false); setQ(''); };
  const custom = q.trim() && !options.some((o) => norm(o) === norm(q));
  return (
    <>
      <button type="button" disabled={disabled} aria-invalid={invalid} onClick={() => setOpen(true)}
        className={cn('flex h-11 w-full items-center gap-2.5 rounded-xl border border-input bg-card px-3 text-right text-sm shadow-sm transition-colors hover:border-foreground/25 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:bg-muted/60 disabled:opacity-60 aria-[invalid=true]:border-destructive')}>
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className={cn('flex-1 truncate', !value && 'text-muted-foreground/80')}>{value || placeholder}</span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>
      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setQ(''); }} title={title}>
        <div className="relative mb-3">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input autoFocus className="h-11 rounded-xl pr-9" placeholder="جستجو…" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (list[0]) pick(list[0]); else if (allowCustom && custom) pick(q.trim()); } }} />
        </div>
        <ul className="-mx-1 max-h-[50dvh] space-y-0.5 overflow-y-auto px-1">
          {allowCustom && custom && (
            <li><button type="button" onClick={() => pick(q.trim())} className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-primary hover:bg-secondary/60"><Plus className="h-4 w-4" />استفاده از «{q.trim()}»</button></li>
          )}
          {list.map((o) => (
            <li key={o}><button type="button" onClick={() => pick(o)}
              className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-right text-sm transition-colors hover:bg-muted', value === o && 'bg-secondary font-medium text-primary')}>
              {o}{value === o && <Check className="h-4 w-4" />}
            </button></li>
          ))}
          {!list.length && !custom && <li className="py-8 text-center text-sm text-muted-foreground">موردی یافت نشد</li>}
        </ul>
      </Dialog>
    </>
  );
}
