import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CalendarDays, FileCheck2, ListChecks, Send, Users } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { daysLeft, fa, jDate } from '../../lib/format';
import type { ApplicationRow, CallDetail, ProfileResponse } from '../../lib/types';
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, LinkButton, PageTitle, Skeleton } from '../../components/ui';
import { toast } from '../../components/toast';

export default function CallDetailPage() {
  const { id } = useParams<{ id: string }>();
  const nav = useNavigate();
  const qc = useQueryClient();
  const call = useQuery({ queryKey: ['call', id], queryFn: () => api<CallDetail>(`/calls/${id}`) });
  const apps = useQuery({ queryKey: ['applications'], queryFn: () => api<ApplicationRow[]>('/applications') });
  const profile = useQuery({ queryKey: ['profile'], queryFn: () => api<ProfileResponse>('/profile') });
  const mine = apps.data?.find((a) => a.callId === id);
  const apply = useMutation({
    mutationFn: () => api<{ id: string }>('/applications', { method: 'POST', body: { callId: id } }),
    onSuccess: (a) => { qc.invalidateQueries({ queryKey: ['applications'] }); toast.success('درخواست ایجاد شد؛ مدارک را بارگذاری و ارسال نهایی کنید.'); nav(`/applicant/applications/${a.id}`); },
    onError: (e) => toast.error(e instanceof ApiError ? e.message : 'خطا در ثبت درخواست'),
  });

  if (call.isLoading) return <div className="space-y-4"><Skeleton className="h-12 w-2/3" /><Skeleton className="h-80" /></div>;
  if (call.error || !call.data) return <Alert tone="error">{(call.error as Error)?.message ?? 'فراخوان یافت نشد'}</Alert>;
  const c = call.data;
  const left = daysLeft(c.closesAt);
  const closed = left < 0 || c.status === 'closed';
  const profileDone = (profile.data?.profile.stepCompleted ?? 0) >= 3;

  return (
    <>
      <PageTitle back={{ to: '/applicant/calls', label: 'فراخوان‌ها' }} title={c.title} sub={[c.facultyName, c.departmentName, c.programName].filter(Boolean).join(' · ') || undefined}
        action={mine ? <LinkButton to={`/applicant/applications/${mine.id}`}>مشاهدهٔ درخواست من</LinkButton>
          : <Button size="lg" loading={apply.isPending} disabled={closed || !profileDone} onClick={() => apply.mutate()}><Send className="h-4 w-4" />ثبت درخواست</Button>} />
      {!mine && !closed && profile.data && !profileDone && (
        <Alert tone="warning" className="mb-5">برای ثبت درخواست ابتدا پروندهٔ شخصی خود را کامل کنید. <LinkButton to="/applicant/profile" variant="ghost" size="sm" className="mr-1 text-warning underline">تکمیل پرونده</LinkButton></Alert>
      )}
      {closed && !mine && <Alert tone="error" className="mb-5">مهلت ثبت‌نام این فراخوان به پایان رسیده است.</Alert>}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>شرح فراخوان</CardTitle></CardHeader>
          <CardContent><p className="whitespace-pre-line text-[15px] leading-8 text-foreground/85">{c.description || '—'}</p></CardContent>
        </Card>
        <div className="space-y-5">
          <Card>
            <CardContent className="divide-y pt-2 text-sm">
              <div className="flex items-center justify-between py-3"><span className="flex items-center gap-2 text-muted-foreground"><CalendarDays className="h-4 w-4" />آغاز ثبت‌نام</span><span>{jDate(c.opensAt)}</span></div>
              <div className="flex items-center justify-between py-3"><span className="flex items-center gap-2 text-muted-foreground"><CalendarClock className="h-4 w-4" />مهلت ثبت‌نام</span><span className="font-medium">{jDate(c.closesAt, true)}</span></div>
              {!closed && <div className="flex items-center justify-between py-3"><span className="text-muted-foreground">زمان باقی‌مانده</span><Badge tone={left <= 3 ? 'destructive' : left <= 7 ? 'warning' : 'success'}>{left <= 0 ? 'امروز' : `${fa(left)} روز`}</Badge></div>}
              {c.capacity ? <div className="flex items-center justify-between py-3"><span className="flex items-center gap-2 text-muted-foreground"><Users className="h-4 w-4" />ظرفیت</span><span>{fa(c.capacity)} نفر</span></div> : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="flex items-center gap-2"><FileCheck2 className="h-4 w-4 text-primary" />مدارک لازم</CardTitle></CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                {c.requiredDocuments.map((d) => <li key={d.id} className="flex items-center justify-between gap-2"><span>{d.title}</span>{d.required ? <Badge tone="destructive">الزامی</Badge> : <Badge>اختیاری</Badge>}</li>)}
                {!c.requiredDocuments.length && <li className="text-muted-foreground">مدرکی الزامی نیست.</li>}
              </ul>
            </CardContent>
          </Card>
          {!!c.criteria.length && (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><ListChecks className="h-4 w-4 text-primary" />معیارهای ارزیابی</CardTitle></CardHeader>
              <CardContent><ul className="space-y-2 text-sm">{c.criteria.map((k) => <li key={k.id} className="flex justify-between"><span>{k.title}</span><span className="tabular-nums text-muted-foreground">{fa(k.maxScore)} امتیاز</span></li>)}</ul></CardContent>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
