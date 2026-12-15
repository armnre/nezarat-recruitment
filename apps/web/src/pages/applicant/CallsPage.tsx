import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Building2, CalendarClock, Megaphone, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { useMe } from '../../lib/auth';
import { daysLeft, fa, jDate } from '../../lib/format';
import type { ApplicationRow, PublicCall } from '../../lib/types';
import { Badge, Card, EmptyState, PageTitle, SearchInput, Skeleton } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

export default function CallsPage() {
  const [q, setQ] = useState('');
  const { data: me } = useMe();
  const slug = me?.tenant?.slug;
  const calls = useQuery({ queryKey: ['public-calls', slug], enabled: !!slug, queryFn: () => api<PublicCall[]>(`/public/${slug}/calls`) });
  const apps = useQuery({ queryKey: ['applications'], queryFn: () => api<ApplicationRow[]>('/applications') });
  const list = (calls.data ?? []).filter((c) => !q.trim() || `${c.title} ${c.facultyName ?? ''} ${c.departmentName ?? ''} ${c.description}`.includes(q.trim()));

  return (
    <>
      <PageTitle title="فراخوان‌های فعال" sub="فراخوان متناسب با تخصص خود را انتخاب و درخواست خود را ثبت کنید." action={<SearchInput value={q} onChange={setQ} placeholder="جستجوی عنوان، دانشکده یا گروه" />} />
      {calls.isLoading ? <div className="grid gap-4 md:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}</div>
        : !list.length ? <Card><EmptyState icon={Megaphone} title={q ? 'فراخوانی با این عبارت یافت نشد' : 'در حال حاضر فراخوان فعالی وجود ندارد'} description={q ? 'عبارت دیگری را امتحان کنید.' : 'فراخوان‌های جدید در همین صفحه اعلام می‌شوند.'} /></Card>
        : (
          <div className="grid gap-4 md:grid-cols-2">
            {list.map((c) => {
              const mine = apps.data?.find((a) => a.callId === c.id);
              const left = daysLeft(c.closesAt);
              return (
                <Link key={c.id} to={`/applicant/calls/${c.id}`} className="group">
                  <Card className="flex h-full flex-col p-5 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-hover:shadow-elevated">
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <h2 className="text-[15px] font-bold leading-7">{c.title}</h2>
                      {mine ? <StatusBadge status={mine.status} /> : left <= 7 ? <Badge tone={left <= 2 ? 'destructive' : 'warning'}>{left <= 0 ? 'آخرین روز' : `${fa(left)} روز مانده`}</Badge> : <Badge tone="success">باز</Badge>}
                    </div>
                    {(c.facultyName || c.departmentName) && <p className="mb-2 flex items-center gap-1.5 text-sm text-muted-foreground"><Building2 className="h-4 w-4 shrink-0" />{[c.facultyName, c.departmentName, c.programName].filter(Boolean).join(' · ')}</p>}
                    <p className="line-clamp-2 text-sm leading-7 text-muted-foreground">{c.description}</p>
                    <div className="mt-4 flex flex-1 items-end"><div className="flex w-full items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1.5"><CalendarClock className="h-4 w-4" />مهلت: {jDate(c.closesAt)}</span>
                      {c.capacity ? <span className="flex items-center gap-1.5"><Users className="h-4 w-4" />ظرفیت {fa(c.capacity)} نفر</span> : null}
                      <ArrowLeft className="mr-auto h-4 w-4 text-primary opacity-0 transition-opacity group-hover:opacity-100" /></div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
    </>
  );
}
