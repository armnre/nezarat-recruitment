import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { APPLICATION_STATUSES, STATUS_LABELS_FA } from '@nezarat/shared';
import { api } from '../../lib/api';
import { fa, jDate } from '../../lib/format';
import type { AdminStats } from '../../lib/types';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, Skeleton, StatCard } from '../../components/ui';
import { ClipboardCheck, FileStack, Hourglass, Megaphone, Plus, Users } from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import { PageTitle } from '../applicant/ApplicantLayout';

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api<AdminStats>('/admin/stats') });
  if (isLoading || !data) return <div className="space-y-4"><Skeleton className="h-24" /><Skeleton className="h-72" /></div>;
  const count = (s: string) => data.byStatus.find((b) => b.status === s)?.count ?? 0;
  const total = data.byStatus.filter((b) => b.status !== 'draft').reduce((a, b) => a + b.count, 0);
  const chart = APPLICATION_STATUSES.filter((s) => s !== 'draft').map((s) => ({ name: STATUS_LABELS_FA[s], value: count(s) }));
  const kpis = [['پرونده‌های ارسال‌شده', total], ['در انتظار بررسی اولیه', count('submitted') + count('screening')], ['در دست کمیته', count('committee_review') + count('interview')], ['فراخوان باز', data.openCalls], ['اعضای فعال کمیته', data.activeMembers]] as const;
  return (
    <>
      <PageTitle title="پیشخوان مدیریت" sub="نمای کلی فرایند جذب در دانشگاه" action={<LinkButton to="/admin/calls/new"><Plus className="h-4 w-4" />فراخوان جدید</LinkButton>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        {kpis.map(([l, v], i) => <StatCard key={l} label={l} value={v} icon={[FileStack, Hourglass, ClipboardCheck, Megaphone, Users][i]} tone={(['primary', 'warning', 'accent', 'success', 'primary'] as const)[i]} />)}
      </div>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader><CardTitle>پرونده‌ها بر اساس وضعیت</CardTitle></CardHeader>
          <CardContent className="h-72" dir="ltr">
            <ResponsiveContainer><BarChart data={chart} layout="vertical" margin={{ left: 10, right: 10 }}>
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" orientation="right" width={95} tick={{ fontSize: 11 }} />
              <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} contentStyle={{ borderRadius: 10, border: '1px solid hsl(var(--border))', fontFamily: 'Vazirmatn' }} formatter={(v) => [fa(Number(v)), 'تعداد']} /><Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} barSize={18} />
            </BarChart></ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>آخرین فعالیت پرونده‌ها</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {!data.recent.length && <EmptyState icon={FileStack} title="هنوز پرونده‌ای ارسال نشده است" />}
            {data.recent.map((r) => (
              <Link key={r.id} to={`/admin/applications/${r.id}`} className="flex items-center justify-between gap-2 rounded-md p-2 text-sm hover:bg-muted">
                <span className="min-w-0"><span className="block truncate font-medium">{r.applicantName || 'بدون نام'}</span><span className="block truncate text-xs text-muted-foreground">{r.callTitle} · {jDate(r.submittedAt)}</span></span>
                <StatusBadge status={r.status} />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
