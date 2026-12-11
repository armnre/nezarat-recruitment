import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ApplicationStatus } from '@nezarat/shared';
import { ArrowLeft, BarChart3, CheckCircle2, ClipboardCheck, FileStack, Hourglass, Megaphone, MessageSquareText, Plus, UserCheck, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { useMe } from '../../lib/auth';
import { fa, jDate } from '../../lib/format';
import type { AdminStats } from '../../lib/types';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, Skeleton, StatCard } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

const PIPE: { label: string; statuses: ApplicationStatus[]; color: string }[] = [
  { label: 'ارسال‌شده', statuses: ['submitted', 'screening', 'incomplete'], color: 'hsl(var(--info))' },
  { label: 'تحصیلات تکمیلی', statuses: ['graduate_review'], color: 'hsl(var(--warning))' },
  { label: 'بررسی کمیته', statuses: ['committee_review', 'interview'], color: 'hsl(var(--primary))' },
  { label: 'امتیازدهی / هستهٔ گزینش', statuses: ['scored', 'selection_review'], color: 'hsl(var(--accent))' },
  { label: 'پذیرفته / ذخیره', statuses: ['accepted', 'reserve'], color: 'hsl(var(--success))' },
  { label: 'رد / انصراف', statuses: ['rejected', 'withdrawn'], color: 'hsl(var(--destructive))' },
];
const tip = { borderRadius: 12, border: '1px solid hsl(var(--border))', fontFamily: 'Vazirmatn', fontSize: 12 };

export default function AdminDashboard() {
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ['admin-stats'], queryFn: () => api<AdminStats>('/admin/stats'), refetchInterval: 60_000 });
  if (isLoading || !data) return <div className="space-y-4"><Skeleton className="h-36 rounded-2xl" /><div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}</div><Skeleton className="h-80" /></div>;
  const count = (s: string) => data.byStatus.find((b) => b.status === s)?.count ?? 0;
  const total = data.byStatus.filter((b) => b.status !== 'draft').reduce((a, b) => a + b.count, 0);
  const pipe = PIPE.map((p) => ({ ...p, value: p.statuses.reduce((a, s) => a + count(s), 0) }));
  const waiting = count('submitted') + count('screening');
  const trend = buildTrend(data.daily ?? []);
  const name = (me as { fullName?: string } | undefined)?.fullName;

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-sidebar p-5 text-white shadow-card sm:p-7">
        <div className="bg-grid absolute inset-0 opacity-40" /><div className="absolute -left-16 -top-20 h-64 w-64 rounded-full bg-primary/50 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-white/65">پیشخوان مدیریت</p>
            <h1 className="mt-1 text-xl font-bold sm:text-2xl">{name ? `${name}، خوش آمدید` : 'خوش آمدید'}</h1>
            <p className="mt-2 text-sm text-white/75">{waiting ? <>{fa(waiting)} پرونده در انتظار بررسی اولیه است.</> : 'پروندهٔ معطلی در صف بررسی اولیه وجود ندارد.'}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton to="/admin/calls/new" variant="accent"><Plus className="h-4 w-4" />فراخوان جدید</LinkButton>
            <LinkButton to="/admin/applications" variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/20">مشاهدهٔ پرونده‌ها</LinkButton>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="پرونده‌های ارسال‌شده" value={total} icon={FileStack} hint={`${fa(data.applicants ?? 0)} متقاضی`} />
        <StatCard label="در انتظار بررسی اولیه" value={waiting} icon={Hourglass} tone="warning" />
        <StatCard label="در دست کمیته" value={count('committee_review') + count('interview')} icon={ClipboardCheck} tone="accent" hint={`${fa(data.activeMembers)} داور فعال`} />
        <StatCard label="پذیرفته‌شده" value={count('accepted')} icon={CheckCircle2} tone="success" hint={`${fa(data.openCalls)} فراخوان باز از ${fa(data.totalCalls)}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between"><CardTitle>روند ارسال پرونده‌ها</CardTitle><span className="text-xs text-muted-foreground">۳۰ روز اخیر</span></CardHeader>
          <CardContent className="h-64" dir="ltr">
            <ResponsiveContainer><AreaChart data={trend} margin={{ left: -20, right: 8, top: 8 }}>
              <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="hsl(var(--primary))" stopOpacity={0.35} /><stop offset="1" stopColor="hsl(var(--primary))" stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={4} tickLine={false} axisLine={false} reversed />
              <YAxis allowDecimals={false} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} orientation="right" />
              <Tooltip contentStyle={tip} formatter={(v) => [fa(Number(v)), 'پرونده']} labelFormatter={(l) => String(l)} />
              <Area type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2.5} fill="url(#g1)" />
            </AreaChart></ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>قیف فرایند جذب</CardTitle></CardHeader>
          <CardContent>
            {total ? (
              <div className="flex items-center gap-4">
                <div className="h-36 w-36 shrink-0"><ResponsiveContainer><PieChart><Pie data={pipe} dataKey="value" innerRadius={42} outerRadius={66} paddingAngle={2} stroke="none">{pipe.map((p) => <Cell key={p.label} fill={p.color} />)}</Pie><Tooltip contentStyle={tip} formatter={(v, n) => [fa(Number(v)), String(n)]} /></PieChart></ResponsiveContainer></div>
                <ul className="flex-1 space-y-2 text-sm">
                  {pipe.map((p) => <li key={p.label} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />{p.label}</span><span className="font-bold tabular-nums">{fa(p.value)}</span></li>)}
                </ul>
              </div>
            ) : <EmptyState icon={BarChart3} title="هنوز داده‌ای برای نمایش نیست" />}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between"><CardTitle>آخرین فعالیت پرونده‌ها</CardTitle><Link to="/admin/applications" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">همه<ArrowLeft className="h-3.5 w-3.5" /></Link></CardHeader>
          <CardContent className="space-y-1">
            {!data.recent.length && <EmptyState icon={FileStack} title="هنوز پرونده‌ای ارسال نشده است" />}
            {data.recent.map((r) => (
              <Link key={r.id} to={`/admin/applications/${r.id}`} className="flex items-center gap-3 rounded-xl p-2.5 text-sm transition-colors hover:bg-muted">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><UserCheck className="h-4 w-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-medium">{r.applicantName || 'بدون نام'}</span><span className="block truncate text-xs text-muted-foreground">{r.callTitle} · {jDate(r.submittedAt)}</span></span>
                <StatusBadge status={r.status} />
              </Link>
            ))}
          </CardContent>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardHeader><CardTitle>فراخوان‌های اخیر</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {!data.topCalls?.length && <p className="py-4 text-center text-sm text-muted-foreground">فراخوانی ثبت نشده است.</p>}
              {data.topCalls?.map((c) => {
                const max = Math.max(1, ...data.topCalls!.map((x) => x.applications));
                return (
                  <Link key={c.id} to={`/admin/calls/${c.id}`} className="block rounded-lg p-1 hover:bg-muted/50">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-sm"><span className="truncate font-medium">{c.title}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{fa(c.applications)} پرونده</span></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${(c.applications / max) * 100}%` }} /></div>
                  </Link>
                );
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>دسترسی سریع</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-2">
              {([['/admin/committee', 'مدیریت داوری', ClipboardCheck], ['/admin/members', 'اعضای کمیته', Users], ['/admin/calls', 'فراخوان‌ها', Megaphone], ['/admin/templates', 'قالب پیام‌ها', MessageSquareText]] as const).map(([to, l, I]) => (
                <Link key={to} to={to} className="flex flex-col items-center gap-2 rounded-xl border p-3 text-center text-xs font-medium transition-all hover:border-primary/40 hover:bg-secondary/40"><I className="h-5 w-5 text-primary" />{l}</Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function buildTrend(daily: { day: string; count: number }[]) {
  const map = new Map(daily.map((d) => [d.day, d.count]));
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (29 - i));
    const key = d.toISOString().slice(0, 10);
    return { label: new Intl.DateTimeFormat('fa-IR', { month: 'short', day: 'numeric' }).format(d), count: map.get(key) ?? 0 };
  });
}
