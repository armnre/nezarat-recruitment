import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, BadgeCheck, FileCheck2, GraduationCap, KeyRound, Lock, Mail, ShieldCheck, Smartphone, Timer } from 'lucide-react';
import { mobileSchema, toLatinDigits } from '@nezarat/shared';
import { api, ApiError, setCsrf } from '../lib/api';
import { useMe } from '../lib/auth';
import { useQuery } from '@tanstack/react-query';
import { useTenant } from '../lib/tenant';
import { fa } from '../lib/format';
import { Alert, Button, Field, Input, Segmented } from '../components/ui';
import type { Me } from '../lib/types';

const FEATURES = [
  { icon: Smartphone, title: 'ورود امن با رمز یک‌بارمصرف', text: 'بدون نیاز به ثبت‌نام جداگانه و رمز عبور' },
  { icon: FileCheck2, title: 'پروندهٔ الکترونیکی کامل', text: 'رزومهٔ ساختارمند و بارگذاری امن مدارک' },
  { icon: BadgeCheck, title: 'پیگیری شفاف وضعیت', text: 'اطلاع‌رسانی پیامکی در هر مرحله از بررسی' },
];

export default function LoginPage() {
  const { data: me } = useMe();
  if (me) return <Navigate to="/" replace />;
  return <LoginScreen />;
}

function LoginScreen() {
  const [mode, setMode] = useState<'otp' | 'staff'>('otp');
  const tenant = useTenant();
  const tenantName = tenant.data?.name ?? '';
  useEffect(() => { document.title = `ورود · ${tenantName || 'سامانهٔ جذب اساتید'}`; }, [tenantName]);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-sidebar p-12 text-white lg:flex lg:flex-col">
        <div className="bg-grid absolute inset-0 opacity-60" />
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-primary/50 blur-3xl" />
        <div className="absolute -bottom-40 left-10 h-96 w-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-accent-foreground"><GraduationCap className="h-7 w-7" /></div>
          <div><div className="text-lg font-bold">{tenantName || 'سامانهٔ جذب'}</div><div className="text-xs text-white/60">معاونت آموزشی · ادارهٔ جذب هیئت علمی</div></div>
        </div>
        <div className="relative my-auto max-w-lg space-y-8 py-12">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-white/80"><span className="h-1.5 w-1.5 rounded-full bg-accent" />درگاه رسمی جذب اعضای هیئت علمی</span>
            <h1 className="text-[40px] font-bold leading-[1.45]">سامانهٔ جذب و گزینش<br /><span className="text-accent">اعضای هیئت علمی</span></h1>
            <p className="leading-8 text-white/70">ثبت‌نام، تکمیل پرونده، ارسال درخواست و پیگیری وضعیت؛ همه به‌صورت الکترونیکی و بدون نیاز به مراجعهٔ حضوری.</p>
          </div>
          <ul className="space-y-4">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex items-start gap-4">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5"><f.icon className="h-5 w-5 text-accent" /></div>
                <div><div className="font-medium">{f.title}</div><div className="text-sm text-white/60">{f.text}</div></div>
              </li>
            ))}
          </ul>
        </div>
        <p className="relative flex items-center gap-2 text-xs text-white/50"><Lock className="h-3.5 w-3.5" />اطلاعات شما رمزنگاری و محرمانه نگهداری می‌شود.</p>
      </aside>

      <main className="relative flex min-h-screen flex-col bg-background lg:items-center lg:justify-center lg:p-10">
        <div className="relative overflow-hidden bg-sidebar px-5 pb-16 pt-[max(2rem,env(safe-area-inset-top))] text-white lg:hidden">
          <div className="bg-grid absolute inset-0 opacity-50" />
          <div className="absolute -left-20 -top-24 h-64 w-64 rounded-full bg-primary/60 blur-3xl" />
          <div className="absolute -bottom-24 right-0 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground shadow-lg"><GraduationCap className="h-7 w-7" /></div>
            <div><div className="font-bold">{tenantName || 'سامانهٔ جذب اساتید'}</div><div className="text-xs text-white/65">سامانهٔ جذب و گزینش اعضای هیئت علمی</div></div>
          </div>
          <p className="relative mt-6 text-[22px] font-bold leading-[1.6]">به سامانهٔ جذب <span className="text-accent">خوش آمدید</span></p>
          <p className="relative mt-1 text-sm text-white/70">ثبت‌نام، تکمیل پرونده و پیگیری درخواست به‌صورت آنلاین</p>
        </div>
        <div className="relative z-10 -mt-10 flex flex-1 justify-center px-4 pb-8 lg:mt-0 lg:flex-none lg:px-0">
          <div className="w-full max-w-[440px] animate-in rounded-3xl border bg-card p-5 shadow-elevated sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            <h2 className="text-xl font-bold sm:text-2xl">{mode === 'otp' ? 'ورود و ثبت‌نام اساتید' : 'ورود کارکنان'}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">{mode === 'otp' ? 'متقاضیان با شمارهٔ موبایل ثبت‌نام یا وارد می‌شوند.' : 'ورود اعضای کمیته و مدیران با ایمیل سازمانی.'}</p>
            <Segmented className="mb-6 mt-6 grid w-full grid-cols-2 rounded-xl [&>button]:justify-center [&>button]:rounded-lg [&>button]:py-2" value={mode} onChange={setMode}
              options={[['otp', <><Smartphone className="h-4 w-4" />متقاضیان</>], ['staff', <><KeyRound className="h-4 w-4" />کمیته و مدیران</>]] as const} />
            {tenant.isFetched && !tenant.data && mode === 'otp' && <Alert tone="error" className="mb-4">دانشگاهی برای این نشانی ثبت نشده است.</Alert>}
            <div key={mode} className="animate-in">{mode === 'otp' ? <OtpForm /> : <StaffForm />}</div>
            <div className="mt-8 flex items-center justify-center gap-4 text-[11px] text-muted-foreground">
              <span className="inline-flex items-center gap-1"><Lock className="h-3.5 w-3.5" />ارتباط امن</span>
              <span className="h-3 w-px bg-border" />
              <span className="inline-flex items-center gap-1"><ShieldCheck className="h-3.5 w-3.5" />حفظ محرمانگی</span>
            </div>
          </div>
        </div>
        <p className="px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs leading-6 text-muted-foreground lg:absolute lg:inset-x-0 lg:bottom-6 lg:pb-0">ورود شما به معنای پذیرش قوانین و مقررات سامانه است. در صورت بروز مشکل با ادارهٔ جذب هیئت علمی تماس بگیرید.</p>
      </main>
    </div>
  );
}

function useFinish() {
  const qc = useQueryClient();
  return (r: { user: Me; csrfToken: string }) => {
    setCsrf(r.csrfToken);
    qc.clear();
    // بارگذاری کامل تا نشست، دانشگاه و منوی نقش بدون نیاز به رفرش دستی درست بارگیری شوند
    const roles: string[] = r.user?.roles ?? [];
    const home = roles.includes('super_admin') || roles.includes('university_admin') ? '/admin'
      : roles.includes('committee_member') || roles.includes('committee_chair') ? '/committee'
      : roles.includes('applicant') ? '/applicant' : '/';
    window.location.replace(home);
  };
}

const digits = (v: string) => toLatinDigits(v).replace(/\D/g, '');

function OtpForm() {
  const { data: tenantInfo } = useTenant();
  const finish = useFinish();
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'mobile' | 'code'>('mobile');
  const [left, setLeft] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoCode, setDemoCode] = useState('');
  const cfg = useQuery({ queryKey: ['auth-config'], queryFn: () => api<{ otpEnabled: boolean; smsDemo: boolean }>('/public/auth-config'), staleTime: Infinity });

  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);

  const request = async () => {
    setError('');
    const m = mobileSchema.safeParse(mobile);
    if (!m.success) return setError(m.error.issues[0].message);
    setBusy(true);
    try {
      const r = await api<{ expiresIn: number; demoCode?: string }>('/auth/otp/request', { method: 'POST', body: { tenantSlug: tenantInfo?.slug ?? '', mobile } });
      setStep('code'); setCode(''); setLeft(r.expiresIn); setDemoCode(r.demoCode ?? '');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'خطا در ارسال کد');
    } finally { setBusy(false); }
  };
  const inFlight = useRef(false);
  const verify = async (c = code) => {
    // جلوگیری از ارسال هم‌زمان دو درخواست (تکمیل خودکار + دکمه)، که دومی را «کد نادرست» نشان می‌داد
    if (inFlight.current || c.length !== 6) return;
    inFlight.current = true;
    setError('');
    setBusy(true);
    try {
      finish(await api('/auth/otp/verify', { method: 'POST', body: { tenantSlug: tenantInfo?.slug ?? '', mobile, code: c } }));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'کد واردشده صحیح نیست');
      setCode('');
      inFlight.current = false;
      setBusy(false);
    }
  };
  const mm = String(Math.floor(left / 60)).padStart(1, '0'), ss = String(left % 60).padStart(2, '0');

  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); step === 'mobile' ? request() : verify(); }}>
      {error && <Alert tone="error">{error}</Alert>}
      {step === 'mobile' ? (
        <>
          <Field label="شمارهٔ تلفن همراه" hint="کد تأیید ۶ رقمی به این شماره پیامک می‌شود.">
            <div className="relative">
              <Smartphone className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input dir="ltr" inputMode="tel" autoComplete="tel" placeholder="09xx xxx xxxx" maxLength={11} className="h-12 rounded-xl pr-11 text-base tracking-wider"
                value={mobile} onChange={(e) => setMobile(digits(e.target.value))} autoFocus />
            </div>
          </Field>
          {cfg.data?.smsDemo && <Alert tone="warning">ارسال پیامک هنوز فعال نشده است؛ کد تأیید پس از درخواست، روی همین صفحه نمایش داده می‌شود.</Alert>}
          <Button className="w-full rounded-xl" size="lg" loading={busy} disabled={mobile.length < 11}>دریافت کد تأیید</Button>
          <p className="text-center text-xs leading-6 text-muted-foreground">اولین بار است وارد می‌شوید؟ با همین شماره حساب شما خودکار ساخته می‌شود و می‌توانید پرونده‌تان را تکمیل کنید.</p>
        </>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-lg bg-secondary/60 px-4 py-3 text-sm">
            <span>کد ارسال‌شده به <span dir="ltr" className="font-bold">{fa(mobile)}</span></span>
            <button type="button" className="inline-flex items-center gap-1 text-primary hover:underline" onClick={() => { setStep('mobile'); setCode(''); setError(''); }}><ArrowRight className="h-3.5 w-3.5" />ویرایش</button>
          </div>
          {demoCode && (
            <div className="rounded-xl border border-accent/40 bg-accent/10 p-4">
              <div className="text-xs font-medium text-accent-foreground">حالت آزمایشی · کد تأیید شما (این کد را در کادر زیر وارد کنید)</div>
              <div className="mt-2 flex items-center justify-between gap-3">
                <span dir="ltr" className="text-2xl font-bold tracking-[0.35em] tabular-nums">{fa(demoCode)}</span>
                <Button type="button" size="sm" disabled={busy} onClick={() => { setCode(demoCode); void verify(demoCode); }}>استفاده از کد</Button>
              </div>
            </div>
          )}
          <Field label="کد تأیید">
            <Input dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="––––––" className="h-14 rounded-xl text-center text-2xl font-bold tracking-[0.6em]" value={code}
              onChange={(e) => { const v = digits(e.target.value).slice(0, 6); setCode(v); if (v.length === 6) void verify(v); }} autoFocus />
          </Field>
          <Button className="w-full rounded-xl" size="lg" loading={busy} disabled={code.length < 6}><ShieldCheck className="h-5 w-5" />ورود به سامانه</Button>
          <div className="text-center text-sm">
            {left > 0 ? <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Timer className="h-4 w-4" />ارسال مجدد تا <span className="tabular-nums">{fa(`${mm}:${ss}`)}</span></span>
              : <button type="button" disabled={busy} className="font-medium text-primary hover:underline" onClick={request}>ارسال مجدد کد</button>}
          </div>
        </>
      )}
    </form>
  );
}

function StaffForm() {
  const { data: tenantInfo } = useTenant();
  const finish = useFinish();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setError('');
    setBusy(true);
    try {
      type R = { user: Me; csrfToken: string };
      // ابتدا کاربر دانشگاه، در غیر این صورت مدیر ارشد سامانه — بدون نیاز به انتخاب دستی
      let r: R;
      try {
        r = await api<R>('/auth/login', { method: 'POST', body: { email, password, tenantSlug: tenantInfo?.slug ?? '' } });
      } catch (e) {
        if (!(e instanceof ApiError) || e.status === 0 || e.status === 429 || e.status >= 500) throw e;
        r = await api<R>('/auth/login', { method: 'POST', body: { email, password } });
      }
      finish(r);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'ایمیل یا رمز عبور نادرست است');
    } finally { setBusy(false); }
  };
  return (
    <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="ایمیل سازمانی">
        <div className="relative"><Mail className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input dir="ltr" type="email" autoComplete="username" className="h-12 rounded-xl pr-11" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus /></div>
      </Field>
      <Field label="رمز عبور">
        <div className="relative"><Lock className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
          <Input dir="ltr" type="password" autoComplete="current-password" className="h-12 rounded-xl pr-11" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
      </Field>
      <Button className="w-full rounded-xl" size="lg" loading={busy}>ورود</Button>
    </form>
  );
}
