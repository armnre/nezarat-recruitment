import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, Inbox } from 'lucide-react';
import type { ApplicationStatus } from '@nezarat/shared';
import { api } from '../../lib/api';
import { useMe } from '../../lib/auth';
import { jDate } from '../../lib/format';
import type { ApplicationRow } from '../../lib/types';
import { StatusBadge } from '../../components/StatusBadge';
import { Card, EmptyState, PageTitle, SearchInput, Segmented, Skeleton } from '../../components/ui';

type Tab = 'mine' | 'all' | 'done';
const DONE: ApplicationStatus[] = ['accepted', 'rejected', 'reserve', 'withdrawn'];

export default function ReviewQueuePage() {
  const { data: me } = useMe();
  const perms = me?.permissions ?? [];
  const myStages = useMemo(() => [
    ...(perms.includes('stage.graduate') ? ['graduate_review'] : []),
    ...(perms.includes('stage.selection') ? ['selection_review'] : []),
  ] as ApplicationStatus[], [perms]);
  const [tab, setTab] = useState<Tab>(myStages.length ? 'mine' : 'all');
  const [q, setQ] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['applications'], queryFn: () => api<ApplicationRow[]>('/applications') });
  const rows = (data ?? []).filter((a) => a.status !== 'draft')
    .filter((a) => tab === 'mine' ? myStages.includes(a.status) : tab === 'done' ? DONE.includes(a.status) : true)
    .filter((a) => !q || `${a.applicantName} ${a.callTitle}`.includes(q));
  const tabs = [...(myStages.length ? [['mine', 'منتظر اقدام من'] as const] : []), ['all', 'همهٔ پرونده‌ها'] as const, ['done', 'تصمیم‌گرفته‌شده'] as const];
  return (
    <div>
      <PageTitle title="کارتابل پرونده‌ها" sub={myStages.length ? 'پرونده‌هایی که در مرحلهٔ شما هستند را بررسی و تأیید یا رد کنید.' : 'مشاهدهٔ کامل روند پرونده‌ها (فقط خواندنی).'} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="overflow-x-auto"><Segmented value={tab} onChange={setTab} options={tabs} /></div>
        <SearchInput value={q} onChange={setQ} placeholder="نام متقاضی یا فراخوان" className="sm:w-72" />
      </div>
      {isLoading ? <Skeleton className="h-64" /> : !rows.length ? <EmptyState icon={Inbox} title="پرونده‌ای نیست" description="در این بخش پرونده‌ای برای نمایش وجود ندارد." /> : (
        <Card className="divide-y">
          {rows.map((a) => (
            <Link key={a.id} to={`/review/applications/${a.id}`} className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/50">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{a.applicantName}</p>
                <p className="truncate text-xs text-muted-foreground">{a.callTitle}{a.submittedAt && ` · ارسال ${jDate(a.submittedAt)}`}</p>
              </div>
              <StatusBadge status={a.status} />
              <ChevronLeft className="h-4 w-4 shrink-0 text-muted-foreground" />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
