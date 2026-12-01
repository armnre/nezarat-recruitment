import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { ArrowRight, ArrowLeft, Baby, Check, GraduationCap, Heart, HeartHandshake, IdCard, Mail, MapPinned, Minus, Plus, ShieldCheck, User, UserRound, Users } from 'lucide-react';
import { familyStepSchema, identityStepSchema } from '@nezarat/shared';
import { api, ApiError } from '../../lib/api';
import { cn, fa } from '../../lib/format';
import { IRAN, PROVINCES } from '../../lib/iran';
import type { Profile, ProfileResponse } from '../../lib/types';
import { Alert, Button, Field, Input, Skeleton, Textarea } from '../../components/ui';
import { JalaliDateInput } from '../../components/JalaliDateInput';
import { SearchPicker } from '../../components/SearchPicker';
import { OptionCards } from '../../components/OptionCards';
import { PageTitle } from './ApplicantLayout';
import { ResumeSectionEditor } from './ResumeSectionEditor';
import { ProfileSummary } from './ProfileSummary';
import { toast } from '../../components/toast';

const STEPS = [
  { title: 'اطلاعات هویتی', sub: 'مشخصات فردی و نشانی', icon: IdCard },
  { title: 'سوابق تحصیلی', sub: 'مدارک دانشگاهی', icon: GraduationCap },
  { title: 'اطلاعات خانوادگی', sub: 'وضعیت تأهل', icon: Users },
];

export default function ProfilePage() {
  const { data, isLoading } = useQuery({ queryKey: ['profile'], queryFn: () => api<ProfileResponse>('/profile') });
  const [step, setStep] = useState<number | null>(null);
  if (isLoading || !data) return <div className="space-y-4"><Skeleton className="h-10 w-48" /><Skeleton className="h-20" /><Skeleton className="h-96" /></div>;
  const done = data.profile.stepCompleted;
  const current = step ?? Math.min(done, 2);
  if (done >= 3 && step === null) return <ProfileSummary data={data} onEdit={(i) => { setStep(i); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />;
  const go = (i: number) => { setStep(i < 0 ? null : i); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const pct = Math.round((Math.min(done, 3) / 3) * 100);

  return (
    <>
      {done >= 3 && <button onClick={() => setStep(null)} className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-primary"><ArrowRight className="h-4 w-4" />بازگشت به مشاهدهٔ پرونده</button>}
      <PageTitle title={done >= 3 ? 'ویرایش پرونده' : 'تکمیل پرونده'} sub="اطلاعات را مرحله‌به‌مرحله وارد کنید؛ هر مرحله جداگانه ذخیره می‌شود و بعداً هم قابل ویرایش است." />
      <div className="mb-6 rounded-2xl border bg-card p-4 shadow-card sm:p-5">
        <div className="mb-4 flex items-center justify-between text-sm">
          <span className="font-medium">پیشرفت پرونده</span>
          <span className={cn('font-bold tabular-nums', pct === 100 ? 'text-success' : 'text-primary')}>{fa(pct)}٪</span>
        </div>
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-gradient-to-l from-primary to-accent transition-all duration-700" style={{ width: `${Math.max(pct, 4)}%` }} /></div>
        <ol className="grid grid-cols-3 gap-2">
          {STEPS.map((s, i) => {
            const ok = done > i, on = current === i;
            return (
              <li key={s.title}>
                <button disabled={i > done} onClick={() => go(i)}
                  className={cn('flex w-full flex-col items-center gap-2 rounded-xl p-2.5 text-center transition-all disabled:cursor-not-allowed disabled:opacity-45 sm:flex-row sm:text-right', on ? 'bg-secondary/70 ring-1 ring-primary/20' : 'hover:bg-muted/60')}>
                  <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors', ok ? 'bg-success text-white' : on ? 'bg-primary text-primary-foreground shadow-md shadow-primary/25' : 'bg-muted text-muted-foreground')}>
                    {ok && !on ? <Check className="h-5 w-5" /> : <s.icon className="h-5 w-5" />}
                  </span>
                  <span className="min-w-0"><span className="block text-xs font-medium sm:text-sm">{s.title}</span><span className="hidden text-[11px] text-muted-foreground sm:block">{ok ? 'تکمیل شده' : s.sub}</span></span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div key={current} className="animate-in">
        {current === 0 && <IdentityStep profile={data.profile} onDone={() => go(1)} />}
        {current === 1 && <EducationStep data={data} onDone={() => go(2)} />}
        {current === 2 && <FamilyStep profile={data.profile} onDone={() => go(-1)} />}
      </div>
    </>
  );
}

function Section({ icon: Icon, title, sub, children }: { icon: typeof User; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card shadow-card">
      <header className="flex items-center gap-3 border-b px-4 py-3.5 sm:px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-[18px] w-[18px]" /></span>
        <div><h2 className="text-[15px] font-bold">{title}</h2>{sub && <p className="text-xs text-muted-foreground">{sub}</p>}</div>
      </header>
      <div className="grid gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-6">{children}</div>
    </section>
  );
}

function Actions({ loading, label, onClick }: { loading: boolean; label: string; onClick?: () => void }) {
  return (
    <div className="flex flex-col-reverse items-stretch gap-3 rounded-2xl border bg-card/80 p-4 shadow-card sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-xs text-muted-foreground"><ShieldCheck className="h-4 w-4 text-success" />اطلاعات شما محرمانه و فقط برای کمیتهٔ جذب قابل مشاهده است.</p>
      <Button size="lg" className="rounded-xl" loading={loading} onClick={onClick} type={onClick ? 'button' : 'submit'}>{label}<ArrowLeft className="h-4 w-4" /></Button>
    </div>
  );
}

function useSave<T>(path: string, onDone: () => void) {
  const qc = useQueryClient();
  const [error, setError] = useState('');
  const m = useMutation({
    mutationFn: (body: T) => api(path, { method: path.endsWith('done') ? 'POST' : 'PUT', body }),
    onSuccess: async () => { setError(''); toast.success('اطلاعات ذخیره شد'); await qc.invalidateQueries({ queryKey: ['profile'] }); qc.invalidateQueries({ queryKey: ['me'] }); onDone(); },
    onError: (e) => { const msg = e instanceof ApiError ? e.message : 'خطا در ذخیره'; setError(msg); toast.error(msg); },
  });
  return { ...m, error };
}

type IdentityIn = z.input<typeof identityStepSchema>;
function IdentityStep({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const form = useForm<IdentityIn>({
    resolver: zodResolver(identityStepSchema),
    defaultValues: {
      firstName: profile.firstName ?? '', lastName: profile.lastName ?? '', fatherName: profile.fatherName ?? '', nationalCode: profile.nationalCode ?? '',
      birthDate: profile.birthDate ?? '', gender: profile.gender ?? undefined, email: profile.email ?? '', province: profile.province ?? '', city: profile.city ?? '', address: profile.address ?? '',
    },
  });
  const save = useSave<IdentityIn>('/profile/identity', onDone);
  const e = form.formState.errors;
  const province = form.watch('province');
  return (
    <form className="space-y-5" noValidate onSubmit={form.handleSubmit(() => save.mutate(form.getValues()), () => toast.error('لطفاً موارد مشخص‌شده را اصلاح کنید'))}>
      {save.error && <Alert tone="error">{save.error}</Alert>}
      <Section icon={UserRound} title="مشخصات فردی" sub="مطابق کارت ملی وارد کنید">
        <Field label="نام *" error={e.firstName?.message}><Input className="h-11 rounded-xl" autoComplete="given-name" {...form.register('firstName')} aria-invalid={!!e.firstName} /></Field>
        <Field label="نام خانوادگی *" error={e.lastName?.message}><Input className="h-11 rounded-xl" autoComplete="family-name" {...form.register('lastName')} aria-invalid={!!e.lastName} /></Field>
        <Field label="نام پدر *" error={e.fatherName?.message}><Input className="h-11 rounded-xl" {...form.register('fatherName')} aria-invalid={!!e.fatherName} /></Field>
        <Field label="کد ملی *" error={e.nationalCode?.message} hint="۱۰ رقم، بدون خط تیره">
          <Input className="h-11 rounded-xl text-center tracking-[0.3em] tabular-nums" dir="ltr" inputMode="numeric" maxLength={10} placeholder="0000000000" {...form.register('nationalCode')} aria-invalid={!!e.nationalCode} />
        </Field>
        <Field label="تاریخ تولد *" error={e.birthDate?.message}>
          <Controller control={form.control} name="birthDate" render={({ field }) => <JalaliDateInput value={field.value || null} onChange={(v) => field.onChange(v ?? '')} maxYear={1390} invalid={!!e.birthDate} showAge />} />
        </Field>
        <Field label="جنسیت *" error={e.gender?.message}>
          <Controller control={form.control} name="gender" render={({ field }) => (
            <OptionCards value={field.value} onChange={field.onChange} invalid={!!e.gender} options={[{ value: 'male', label: 'مرد', icon: User }, { value: 'female', label: 'زن', icon: UserRound }]} />
          )} />
        </Field>
      </Section>
      <Section icon={MapPinned} title="اطلاعات تماس و نشانی" sub="برای مکاتبات و اطلاع‌رسانی">
        <div className="sm:col-span-2"><Field label="ایمیل" error={e.email?.message} hint="اطلاع‌رسانی مراحل بررسی به این نشانی هم ارسال می‌شود">
          <div className="relative"><Mail className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="h-11 rounded-xl pr-9" dir="ltr" type="email" autoComplete="email" placeholder="name@example.com" {...form.register('email')} /></div>
        </Field></div>
        <Field label="استان *" error={e.province?.message}>
          <Controller control={form.control} name="province" render={({ field }) => (
            <SearchPicker title="انتخاب استان" placeholder="استان را انتخاب کنید" options={PROVINCES} value={field.value} invalid={!!e.province}
              onChange={(v) => { if (v !== field.value) form.setValue('city', ''); field.onChange(v); }} />
          )} />
        </Field>
        <Field label="شهر *" error={e.city?.message}>
          <Controller control={form.control} name="city" render={({ field }) => (
            <SearchPicker title={province ? `شهرهای ${province}` : 'انتخاب شهر'} placeholder={province ? 'شهر را انتخاب کنید' : 'ابتدا استان را انتخاب کنید'}
              options={IRAN[province ?? ''] ?? []} value={field.value} invalid={!!e.city} disabled={!province} onChange={field.onChange} />
          )} />
        </Field>
        <div className="sm:col-span-2"><Field label="نشانی کامل *" error={e.address?.message}><Textarea className="rounded-xl" rows={3} placeholder="خیابان، کوچه، پلاک، واحد، کد پستی" {...form.register('address')} aria-invalid={!!e.address} /></Field></div>
      </Section>
      <Actions loading={save.isPending} label="ذخیره و مرحلهٔ بعد" />
    </form>
  );
}

function EducationStep({ data, onDone }: { data: ProfileResponse; onDone: () => void }) {
  const save = useSave<undefined>('/profile/education-done', onDone);
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-card shadow-card">
        <header className="flex items-center gap-3 border-b px-4 py-3.5 sm:px-6">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><GraduationCap className="h-[18px] w-[18px]" /></span>
          <div><h2 className="text-[15px] font-bold">سوابق تحصیلی</h2><p className="text-xs text-muted-foreground">از مدرک کارشناسی تا آخرین مدرک تحصیلی خود را ثبت کنید.</p></div>
        </header>
        <div className="p-4 sm:p-6"><ResumeSectionEditor section="education" items={data.resume.education} /></div>
      </section>
      {save.error && <Alert tone="error">{save.error}</Alert>}
      <Actions loading={save.isPending} label="تأیید و مرحلهٔ بعد" onClick={() => save.mutate(undefined)} />
    </div>
  );
}

type FamilyIn = z.input<typeof familyStepSchema>;
function FamilyStep({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const form = useForm<FamilyIn>({
    resolver: zodResolver(familyStepSchema),
    defaultValues: { maritalStatus: profile.maritalStatus ?? undefined, spouseName: profile.family?.spouseName ?? '', childrenCount: profile.family?.childrenCount ?? 0 },
  });
  const save = useSave<FamilyIn>('/profile/family', onDone);
  const e = form.formState.errors;
  const married = form.watch('maritalStatus') === 'married';
  return (
    <form className="space-y-5" noValidate onSubmit={form.handleSubmit(() => save.mutate(form.getValues()))}>
      {save.error && <Alert tone="error">{save.error}</Alert>}
      <Section icon={HeartHandshake} title="اطلاعات خانوادگی">
        <div className="sm:col-span-2"><Field label="وضعیت تأهل *" error={e.maritalStatus?.message}>
          <Controller control={form.control} name="maritalStatus" render={({ field }) => (
            <OptionCards cols={2} value={field.value === 'other' ? undefined : field.value} onChange={field.onChange} invalid={!!e.maritalStatus}
              options={[{ value: 'single', label: 'مجرد', icon: User }, { value: 'married', label: 'متأهل', icon: Heart }]} />
          )} />
        </Field></div>
        {married && <Field label="نام و نام خانوادگی همسر"><Input className="h-11 rounded-xl" {...form.register('spouseName')} /></Field>}
        <Field label="تعداد فرزندان" error={e.childrenCount?.message}>
          <Controller control={form.control} name="childrenCount" render={({ field }) => {
            const n = Number(field.value) || 0;
            return (
              <div className="flex h-11 items-center justify-between rounded-xl border border-input bg-card px-1.5 shadow-sm">
                <Button type="button" size="icon" variant="ghost" aria-label="کاهش" disabled={n <= 0} onClick={() => field.onChange(n - 1)}><Minus className="h-4 w-4" /></Button>
                <span className="flex items-center gap-2 font-bold tabular-nums"><Baby className="h-4 w-4 text-muted-foreground" />{fa(n)}</span>
                <Button type="button" size="icon" variant="ghost" aria-label="افزایش" disabled={n >= 20} onClick={() => field.onChange(n + 1)}><Plus className="h-4 w-4" /></Button>
              </div>
            );
          }} />
        </Field>
      </Section>
      <Actions loading={save.isPending} label="ذخیره و پایان" />
    </form>
  );
}
