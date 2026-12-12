import * as P from '@radix-ui/react-dialog';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { api } from '../lib/api';
import { cn, fa, jDate } from '../lib/format';

type Item = { id: string; title: string; body: string; readAt: string | null; createdAt: string };
type Data = { items: Item[]; unread: number };

/** زنگ اعلان‌ها: شمار خوانده‌نشده‌ها و فهرست آخرین اعلان‌ها، هر ۶۰ ثانیه تازه می‌شود. */
export function NotificationBell({ dark }: { dark?: boolean }) {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['notifications'], queryFn: () => api<Data>('/notifications'), refetchInterval: 60000, retry: false });
  const refresh = () => qc.invalidateQueries({ queryKey: ['notifications'] });
  const readOne = useMutation({ mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: 'POST' }), onSuccess: refresh });
  const readAll = useMutation({ mutationFn: () => api('/notifications/read-all', { method: 'POST' }), onSuccess: refresh });
  const unread = data?.unread ?? 0;
  return (
    <P.Root>
      <P.Trigger aria-label={unread ? `${fa(unread)} اعلان خوانده‌نشده` : 'اعلان‌ها'}
        className={cn('relative rounded-lg p-2 transition-colors', dark ? 'text-sidebar-foreground/80 hover:bg-white/10 hover:text-white' : 'hover:bg-muted')}>
        <Bell className="h-5 w-5" />
        {unread > 0 && <span className="absolute -left-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread > 9 ? '۹+' : fa(unread)}</span>}
      </P.Trigger>
      <P.Portal>
        <P.Overlay className="animate-fade fixed inset-0 z-40 bg-foreground/30" />
        <P.Content dir="rtl" aria-describedby={undefined}
          className="fixed inset-x-3 top-16 z-50 overflow-hidden rounded-xl border bg-card text-card-foreground shadow-elevated sm:inset-x-auto sm:left-6 sm:w-[380px] lg:top-6">
          <div className="flex items-center justify-between border-b px-4 py-3">
            <P.Title className="text-sm font-bold">اعلان‌ها</P.Title>
            {unread > 0 && <button onClick={() => readAll.mutate()} disabled={readAll.isPending} className="flex items-center gap-1 text-xs text-primary hover:underline"><CheckCheck className="h-3.5 w-3.5" />خواندن همه</button>}
          </div>
          <div className="max-h-[60vh] overflow-y-auto">
            {!data?.items.length ? <div className="px-4 py-10 text-center text-sm text-muted-foreground">اعلانی ندارید</div> : data.items.map((n) => (
              <button key={n.id} onClick={() => !n.readAt && readOne.mutate(n.id)}
                className={cn('flex w-full gap-3 border-b px-4 py-3 text-right last:border-0 hover:bg-muted/60', !n.readAt && 'bg-primary/5')}>
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-primary')} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{n.title}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-muted-foreground">{n.body}</span>
                  <span className="mt-1 block text-[11px] text-muted-foreground/80">{jDate(n.createdAt, true)}</span>
                </span>
              </button>
            ))}
          </div>
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}
