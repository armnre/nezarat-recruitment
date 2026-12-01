import { isoToJalali, jalaliMonthLength, jalaliToIso, JALALI_MONTHS, toJalali } from '@nezarat/shared';
import { CalendarDays } from 'lucide-react';
import { cn, fa } from '../lib/format';

const sel = 'h-full w-full min-w-0 cursor-pointer appearance-none bg-transparent px-2 text-center text-sm outline-none';

/** انتخاب تاریخ شمسی در یک کادر یکپارچه؛ مقدار ورودی/خروجی تاریخ میلادی ISO است (همان که API ذخیره می‌کند). */
export function JalaliDateInput({ value, onChange, minYear = 1320, maxYear, invalid, showAge }: {
  value?: string | null; onChange: (iso: string | null) => void; minYear?: number; maxYear?: number; invalid?: boolean; showAge?: boolean;
}) {
  const now = new Date();
  const thisJy = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate()).jy;
  const top = maxYear ?? thisJy + 5;
  const j = value ? isoToJalali(value) : null;
  const update = (jy?: number, jm?: number, jd?: number) => {
    if (!jy || !jm || !jd) return onChange(null);
    onChange(jalaliToIso(jy, jm, Math.min(jd, jalaliMonthLength(jy, jm))));
  };
  const years = Array.from({ length: top - minYear + 1 }, (_, i) => top - i);
  const days = Array.from({ length: j ? jalaliMonthLength(j.jy, j.jm) : 31 }, (_, i) => i + 1);
  const age = j ? thisJy - j.jy : null;

  return (
    <div>
      <div aria-invalid={invalid} className={cn('flex h-11 items-stretch overflow-hidden rounded-xl border bg-card shadow-sm transition-colors focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/15',
        invalid ? 'border-destructive' : 'border-input hover:border-foreground/25')}>
        <span className="flex items-center border-l bg-muted/40 px-3 text-muted-foreground"><CalendarDays className="h-4 w-4" /></span>
        <select aria-label="روز" className={cn(sel, 'flex-[0.8]')} value={j?.jd ?? ''} onChange={(e) => update(j?.jy ?? thisJy, j?.jm ?? 1, Number(e.target.value))}>
          <option value="">روز</option>{days.map((d) => <option key={d} value={d}>{fa(d)}</option>)}
        </select>
        <span className="my-2.5 w-px bg-border" />
        <select aria-label="ماه" className={cn(sel, 'flex-[1.3]')} value={j?.jm ?? ''} onChange={(e) => update(j?.jy ?? thisJy, Number(e.target.value), j?.jd ?? 1)}>
          <option value="">ماه</option>{JALALI_MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        <span className="my-2.5 w-px bg-border" />
        <select aria-label="سال" className={cn(sel, 'flex-1')} value={j?.jy ?? ''} onChange={(e) => update(Number(e.target.value), j?.jm ?? 1, j?.jd ?? 1)}>
          <option value="">سال</option>{years.map((y) => <option key={y} value={y}>{fa(y)}</option>)}
        </select>
      </div>
      {showAge && age != null && age > 0 && <p className="mt-1.5 text-xs text-muted-foreground">سن تقریبی: {fa(age)} سال</p>}
    </div>
  );
}
