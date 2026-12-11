import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, ChevronLeft, Clock, FolderOpen, Inbox } from 'lucide-react';
import type { ApplicationStatus } from '@nezarat/shared';
import { api } from '../../lib/api';
import { useMe } from '../../lib/auth';
import { fa, jDate } from '../../lib/format';
import type { AdminCallRow, ApplicationRow } from '../../lib/types';
import { StatusBadge } from '../../components/StatusBadge';
import { Card, EmptyState, PageTitle, Pager, SearchInput, Segmented, Select, Skeleton, StatCard } from '../../components/ui';

type Tab = 'mine' | 'all' | 'done';
const DONE: ApplicationStatus[] = ['accepted', 'rejected', 'reserve', 'withdrawn'];
const PER = 20;

export default function ReviewQueuePage() {
  const { data: me } = useMe();
  const perms = me?.permissions ?? [];
  const myStages = useMemo(() => [
    ...(perms.includes('stage.graduate') ? ['graduate_review'] : []),
    ...(perms.includes('stage.selection') ? ['selection_review'] : []),
  ] as ApplicationStatus[], [perms]);
  const [tab, setTab] = useState<Tab>(myStages.length ? 'mine' : 'all');
  const [q, setQ] = useState('');
  const [callId, setCallId] = useState('');
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({ queryKey: ['applications'], queryFn: () => api<ApplicationRow[]>('/applications') });
  const calls = useQuery({ queryKey: ['admin-calls'], queryFn: () => api<AdminCallRow[]>('/admin/calls') });
  const sent = (data ?? []).filter((a) => a.status !== 'draft');
  const rows = sent
    .filter((a) => tab === 'mine' ? myStages.includes(a.status) : tab === 'done' ? DONE.includes(a.status) : true)
    .filter((a) => !callId || a.callId === callId)
    .filter((a) => !q || `${a.applicantName} ${a.callTitle}`.includes(q.trim()));
  const pageRows = rows.slice(page * PER, page * PER + PER);
  const reset = <T,>(fn: (v: T) => void) => (v: T) => { fn(v); setPage(0); };
  const tabs = [...(myStages.length ? [['mine', 'منتظر اقدام من'] as const] : []), ['all', 'همهٔ پرونده‌ها'] as const, ['done', 'تصمیم‌گرفته‌شده'] as const];
  return (
    <div>
      <PageTitle title="کارتابل پرونده‌ها" sub={myStages.length ? 'پرونده‌هایی که در مرحلهٔ شما هستند را بررسی و تأیید یا رد کنید.' : 'مشاهدهٔ کامل روند پرونده‌ها (فقط خواندنی).'} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="کل پرونده‌های ارسالی" value={fa(sent.length)} icon={FolderOpen} />
        <StatCard label={myStages.length ? 'منتظر اقدام من' : 'در جریان بررسی'} value={fa(sent.filter((a) => myStages.length ? myStages.includes(a.status) : !DONE.includes(a.status)).length)} icon={Clock} tone="warning" />
        <StatCard label="تصمیم‌گرفته‌شده" value={fa(sent.filter((a) => DONE.includes(a.status)).length)} icon={CheckCircle2} tone="success" />
      </div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="overflow-x-auto"><Segmented value={tab} onChange={reset(setTab)} options={tabs} /></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Select className="sm:w-56" value={callId} onChange={(e) => reset(setCallId)(e.target.value)}>
            <option value="">همهٔ فراخوان‌ها</option>{(calls.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </Select>
          <SearchInput value={q} onChange={reset(setQ)} placeholder="نام متقاضی یا فراخوان" className="sm:w-64" />
        </div>
      </div>
      {isLoading ? <Skeleton className="h-64" /> : !rows.length ? <EmptyState icon={Inbox} title="پرونده‌ای نیست" description="با این فیلترها پرونده‌ای برای نمایش وجود ندارد." /> : (
        <>
          <Card className="divide-y">
            {pageRows.map((a) => (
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
          <div className="mt-4"><Pager page={page} per={PER} total={rows.length} count={pageRows.length} onChange={setPage} /></div>
        </>
      )}
    </div>
  );
}
