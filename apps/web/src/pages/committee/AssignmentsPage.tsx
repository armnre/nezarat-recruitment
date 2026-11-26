import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, ChevronLeft, ClipboardCheck } from 'lucide-react';
import { api } from '../../lib/api';
import { cn, fa, jDate } from '../../lib/format';
import type { Assignment } from '../../lib/types';
import { Avatar, Badge, Card, EmptyState, SearchInput, Segmented, Skeleton } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';
import { PageTitle } from '../applicant/ApplicantLayout';

const TABS = [['open', 'در انتظار ارزیابی'], ['done', 'ارزیابی‌شده'], ['all', 'همه']] as const;
const STATE: Record<Assignment['status'], [string, 'accent' | 'primary' | 'success']> = {
  pending: ['جدید', 'accent'], in_progress: ['در حال ارزیابی', 'primary'], done: ['ارسال‌شده', 'success'],
};

export default function AssignmentsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['assignments'], queryFn: () => api<Assignment[]>('/committee/assignments') });
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('open');
  const [q, setQ] = useState('');
  const rows = useMemo(() => (data ?? []).filter((a) =>
    (tab === 'all' || (tab === 'done' ? a.status === 'done' : a.status !== 'done')) &&
    (!q || `${a.applicantName} ${a.callTitle}`.includes(q.trim()))), [data, tab, q]);
  const openCount = (data ?? []).filter((a) => a.status !== 'done').length;

  return (
    <>
      <PageTitle title="کارتابل ارزیابی" sub={`${fa(openCount)} پرونده منتظر ارزیابی شماست`} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={tab} onChange={setTab} options={TABS} />
        <SearchInput className="sm:mr-auto" placeholder="جستجوی متقاضی یا فراخوان" value={q} onChange={setQ} />
      </div>
      {isLoading ? <div className="space-y-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}</div> : !rows.length ? (
        <Card><EmptyState icon={ClipboardCheck} title={q ? 'نتیجه‌ای یافت نشد' : 'پرونده‌ای در این بخش نیست'} description={tab === 'open' && !q ? 'پرونده‌های جدید پس از تخصیص توسط رئیس کمیته در اینجا نمایش داده می‌شوند.' : undefined} /></Card>
      ) : (
        <div className="space-y-3">
          {rows.map((a) => {
            const overdue = a.dueAt && a.status !== 'done' && new Date(a.dueAt) < new Date();
            return (
              <Link key={a.id} to={`/committee/applications/${a.applicationId}`} className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="flex items-center gap-4 p-4 transition hover:border-primary/40 hover:shadow-elevated">
                  <Avatar name={a.applicantName} className="hidden sm:inline-flex" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2"><span className="font-bold">{a.applicantName || 'بدون نام'}</span><StatusBadge status={a.applicationStatus} /></div>
                    <div className="mt-1 truncate text-sm text-muted-foreground">{a.callTitle}</div>
                  </div>
                  <div className="hidden text-left text-xs sm:block">
                    {a.dueAt && <div className={cn('flex items-center gap-1', overdue ? 'text-destructive' : 'text-muted-foreground')}><CalendarClock className="h-3.5 w-3.5" />مهلت {jDate(a.dueAt)}</div>}
                    {a.totalScore && a.status === 'done' && <div className="mt-1 font-bold text-foreground">امتیاز: {fa(Number(a.totalScore))} از ۱۰۰</div>}
                  </div>
                  <Badge tone={STATE[a.status][1]}>{STATE[a.status][0]}</Badge>
                  <ChevronLeft className="h-4 w-4 text-muted-foreground" />
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
