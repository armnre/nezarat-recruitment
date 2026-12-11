import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, BookOpen, CheckCircle2, Circle, FileStack, Megaphone, Sparkles } from 'lucide-react';
import { RESUME_SECTIONS } from '@nezarat/shared';
import { api } from '../../lib/api';
import { fa, jDate } from '../../lib/format';
import type { ApplicationRow, ProfileResponse } from '../../lib/types';
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageTitle, Skeleton, StatCard } from '../../components/ui';
import { StatusBadge } from '../../components/StatusBadge';

const STEPS = ['اطلاعات هویتی', 'سوابق تحصیلی', 'اطلاعات خانوادگی'];
const ACTIVE = ['submitted', 'screening', 'incomplete', 'graduate_review', 'committee_review', 'interview', 'scored', 'selection_review'];

export default function DashboardPage() {
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<ProfileResponse>('/profile') });
  const apps = useQuery({ queryKey: ['applications'], queryFn: () => api<ApplicationRow[]>('/applications') });
  const step = Math.min(profile.data?.profile.stepCompleted ?? 0, 3);
  const name = profile.data?.profile.firstName;
  const resumeCount = profile.data ? RESUME_SECTIONS.reduce((a, s) => a + profile.data!.resume[s].length, 0) : 0;
  const list = apps.data ?? [];
  const incomplete = list.filter((a) => a.status === 'incomplete');

  return (
    <>
      <div className="hidden lg:block"><PageTitle title={name ? `${name} عزیز، خوش آمدید` : 'خوش آمدید'} sub="وضعیت پرونده و درخواست‌های خود را از این صفحه دنبال کنید." action={<LinkButton to="/applicant/calls"><Megaphone className="h-4 w-4" />مشاهدهٔ فراخوان‌ها</LinkButton>} /></div>
      <MobileHero name={name} step={step} loading={profile.isLoading} />

      {incomplete.map((a) => (
        <Link key={a.id} to={`/applicant/applications/${a.id}`} className="mb-4 flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/5 p-4 text-sm transition hover:bg-warning/10">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning"><FileStack className="h-5 w-5" /></span>
          <span className="flex-1"><b>نقص مدارک:</b> درخواست «{a.callTitle}» نیاز به اصلاح دارد. لطفاً مدارک را تکمیل و دوباره ارسال کنید.</span>
          <ArrowLeft className="h-4 w-4 text-warning" />
        </Link>
      ))}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="پیشرفت پرونده" value={`${fa(Math.round((step / 3) * 100))}٪`} icon={CheckCircle2} tone={step === 3 ? 'success' : 'warning'} />
        <StatCard label="سوابق ثبت‌شده در رزومه" value={resumeCount} icon={BookOpen} />
        <StatCard label="درخواست‌های در جریان" value={list.filter((a) => ACTIVE.includes(a.status)).length} icon={FileStack} tone="accent" />
        <StatCard label="کل درخواست‌ها" value={list.length} icon={Megaphone} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader><CardTitle>تکمیل پرونده</CardTitle><p className="text-xs text-muted-foreground">پیش از ثبت درخواست، هر سه مرحله را تکمیل کنید.</p></CardHeader>
          <CardContent className="space-y-4">
            {profile.isLoading ? <Skeleton className="h-32" /> : (
              <>
                <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-l from-primary to-primary/70 transition-all duration-700" style={{ width: `${(step / 3) * 100}%` }} /></div>
                <ol className="space-y-3 text-sm">
                  {STEPS.map((s, i) => (
                    <li key={s} className="flex items-center gap-3">
                      {step > i ? <CheckCircle2 className="h-5 w-5 text-success" /> : <Circle className="h-5 w-5 text-muted-foreground/50" />}
                      <span className={step > i ? '' : 'text-muted-foreground'}>{s}</span>
                    </li>
                  ))}
                </ol>
                {step < 3 ? <LinkButton to="/applicant/profile" className="w-full">ادامهٔ تکمیل پرونده</LinkButton>
                  : <div className="flex items-center gap-2 rounded-lg bg-success/10 p-3 text-sm text-success"><Sparkles className="h-4 w-4" />پروندهٔ شما کامل است.</div>}
              </>
            )}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between"><CardTitle>درخواست‌های من</CardTitle>{!!list.length && <span className="text-xs text-muted-foreground">{fa(list.length)} درخواست</span>}</CardHeader>
          <CardContent className="px-2 sm:px-3">
            {apps.isLoading ? <div className="space-y-2 px-3"><Skeleton className="h-16" /><Skeleton className="h-16" /></div>
              : !list.length ? <EmptyState icon={Megaphone} title="هنوز درخواستی ثبت نکرده‌اید" description="فراخوان مناسب را پیدا کنید و درخواست خود را ثبت کنید." action={<LinkButton to="/applicant/calls" variant="outline" size="sm">فراخوان‌های فعال</LinkButton>} />
              : (
                <ul className="space-y-1">
                  {list.map((a) => (
                    <li key={a.id}>
                      <Link to={`/applicant/applications/${a.id}`} className="group flex items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-secondary/50">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary"><FileStack className="h-5 w-5" /></div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{a.callTitle}</p>
                          <p className="text-xs text-muted-foreground">{a.submittedAt ? `ارسال‌شده در ${jDate(a.submittedAt)}` : `مهلت ارسال: ${jDate(a.callClosesAt)}`}</p>
                        </div>
                        <StatusBadge status={a.status} />
                        <ArrowLeft className="h-4 w-4 text-muted-foreground transition-transform group-hover:-translate-x-1" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}

function ProgressRing({ value }: { value: number }) {
  const r = 26, c = 2 * Math.PI * r;
  return (
    <div className="relative h-16 w-16 shrink-0">
      <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90"><circle cx="32" cy="32" r={r} className="fill-none stroke-white/15" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} className="fill-none stroke-accent transition-all duration-700" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value / 100)} /></svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums">{fa(value)}٪</span>
    </div>
  );
}

/** کارت خوشامد مخصوص موبایل: پیشرفت پرونده و میان‌برهای اصلی. */
function MobileHero({ name, step, loading }: { name?: string | null; step: number; loading: boolean }) {
  const pct = Math.round((step / 3) * 100);
  return (
    <div className="mb-5 lg:hidden">
      <div className="relative overflow-hidden rounded-2xl bg-sidebar p-5 text-white shadow-elevated">
        <div className="absolute -left-16 -top-16 h-44 w-44 rounded-full bg-primary/50 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/60">خوش آمدید</p>
            <h1 className="mt-0.5 truncate text-lg font-bold">{name ? `${name} عزیز` : 'متقاضی گرامی'}</h1>
            <p className="mt-1 text-xs leading-5 text-white/70">{loading ? '…' : step < 3 ? 'برای ثبت درخواست، پرونده را کامل کنید.' : 'پروندهٔ شما کامل است؛ آمادهٔ ثبت درخواست.'}</p>
          </div>
          <ProgressRing value={loading ? 0 : pct} />
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <Link to={step < 3 ? '/applicant/profile' : '/applicant/resume'} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-accent text-sm font-medium text-accent-foreground active:scale-[0.98]">
            {step < 3 ? <><CheckCircle2 className="h-4 w-4" />تکمیل پرونده</> : <><BookOpen className="h-4 w-4" />رزومهٔ علمی</>}
          </Link>
          <Link to="/applicant/calls" className="flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 text-sm font-medium active:scale-[0.98]"><Megaphone className="h-4 w-4" />فراخوان‌ها</Link>
        </div>
      </div>
    </div>
  );
}
