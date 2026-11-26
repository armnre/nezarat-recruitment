import { useEffect, useState } from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { cn } from '../lib/format';

type Tone = 'success' | 'error' | 'info';
type Item = { id: number; tone: Tone; text: string };
let items: Item[] = [];
let seq = 0;
const subs = new Set<(i: Item[]) => void>();
const emit = () => subs.forEach((s) => s([...items]));
const dismiss = (id: number) => { items = items.filter((i) => i.id !== id); emit(); };
function push(tone: Tone, text: string) {
  const id = ++seq;
  items = [...items.slice(-3), { id, tone, text }];
  emit();
  setTimeout(() => dismiss(id), tone === 'error' ? 6000 : 3500);
}

/** اعلان‌های کوتاه سراسری. */
export const toast = { success: (t: string) => push('success', t), error: (t: string) => push('error', t), info: (t: string) => push('info', t) };

const ICON = { success: CheckCircle2, error: XCircle, info: Info };
const TONE = { success: 'text-success', error: 'text-destructive', info: 'text-info' };

export function Toaster() {
  const [list, setList] = useState<Item[]>([]);
  useEffect(() => { subs.add(setList); return () => { subs.delete(setList); }; }, []);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 md:bottom-6 md:left-6 md:right-auto md:items-start">
      {list.map((t) => {
        const I = ICON[t.tone];
        return (
          <div key={t.id} className="animate-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-card p-3.5 pr-4 text-sm shadow-elevated">
            <I className={cn('mt-0.5 h-5 w-5 shrink-0', TONE[t.tone])} />
            <p className="flex-1 leading-6">{t.text}</p>
            <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-muted-foreground hover:text-foreground" aria-label="بستن"><X className="h-4 w-4" /></button>
          </div>
        );
      })}
    </div>
  );
}
