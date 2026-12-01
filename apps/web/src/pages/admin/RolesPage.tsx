import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Crown, Gavel, ShieldCheck, UserCog, UserRound, Users, type LucideIcon } from 'lucide-react';
import { api } from '../../lib/api';
import { cn, fa, jDate } from '../../lib/format';
import { Avatar, Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, SearchInput, Segmented, Skeleton } from '../../components/ui';
import { PageTitle } from '../applicant/ApplicantLayout';

const ROLES: { key: string; title: string; desc: string; icon: LucideIcon; panel: string }[] = [
  { key: 'applicant', title: 'متقاضی', desc: 'ثبت‌نام با موبایل، تکمیل پرونده و رزومه، ارسال درخواست و پیگیری وضعیت', icon: UserRound, panel: 'پنل متقاضی' },
  { key: 'committee_member', title: 'عضو کمیته (داور)', desc: 'مشاهدهٔ پرونده‌های تخصیص‌یافته و امتیازدهی بر اساس معیارهای فراخوان', icon: Users, panel: 'پنل کمیته' },
  { key: 'committee_chair', title: 'رئیس کمیته', desc: 'امتیازدهی، تخصیص داور، جمع‌بندی و تصمیم نهایی دربارهٔ پرونده‌ها', icon: Gavel, panel: 'پنل کمیته' },
  { key: 'university_admin', title: 'مدیر دانشگاه', desc: 'مدیریت فراخوان‌ها، پرونده‌ها، کمیته، ساختار سازمانی، قالب پیام و گزارش‌ها', icon: UserCog, panel: 'پنل مدیریت' },
  { key: 'super_admin', title: 'مدیر ارشد سامانه', desc: 'همهٔ اختیارات مدیر دانشگاه به‌علاوهٔ مدیریت دانشگاه‌ها، زیردامنه‌ها و کاربران سامانه', icon: Crown, panel: 'پنل مدیریت + سامانه' },
];
const PERMS: [string, string, string[]][] = [
  ['profile.own', 'مدیریت پرونده شخصی', ['applicant']],
  ['applications.own', 'ارسال و پیگیری درخواست', ['applicant']],
  ['applications.view_assigned', 'مشاهدهٔ پرونده‌های تخصیص‌یافته', ['committee_member', 'committee_chair']],
  ['evaluations.score', 'امتیازدهی', ['committee_member', 'committee_chair']],
  ['evaluations.finalize', 'تصمیم نهایی کمیته', ['committee_chair', 'university_admin', 'super_admin']],
  ['applications.change_status', 'تغییر وضعیت پرونده', ['committee_chair', 'university_admin', 'super_admin']],
  ['applications.view_all', 'مشاهدهٔ همهٔ پرونده‌ها', ['university_admin', 'super_admin']],
  ['calls.manage', 'مدیریت فراخوان‌ها', ['university_admin', 'super_admin']],
  ['org.manage', 'مدیریت ساختار سازمانی', ['university_admin', 'super_admin']],
  ['members.manage', 'مدیریت اعضای کمیته', ['university_admin', 'super_admin']],
  ['templates.manage', 'مدیریت قالب پیام‌ها', ['university_admin', 'super_admin']],
  ['reports.export', 'خروجی گزارش', ['university_admin', 'super_admin']],
  ['platform.manage', 'مدیریت دانشگاه‌ها و کاربران سامانه', ['super_admin']],
];
const title = (k: string) => ROLES.find((r) => r.key === k)?.title ?? k;
type Overview = { counts: { role: string; count: number }[]; staff: { id: string; fullName: string; email: string | null; mobile: string | null; status: string; lastLoginAt: string | null; roles: string[] }[] };

export default function RolesPage() {
  const { data, isLoading } = useQuery({ queryKey: ['admin-roles'], queryFn: () => api<Overview>('/admin/roles') });
  const [tab, setTab] = useState<'roles' | 'matrix' | 'staff'>('roles');
  const [q, setQ] = useState('');
  const staff = useMemo(() => (data?.staff ?? []).filter((u) => !q || `${u.fullName} ${u.email ?? ''} ${u.mobile ?? ''}`.includes(q)), [data, q]);
  const count = (k: string) => data?.counts.find((c) => c.role === k)?.count ?? 0;
  return (
    <>
      <PageTitle title="نقش‌ها و دسترسی‌ها" sub="نقش‌های سامانه، اختیارات هر نقش و کارکنانی که در دانشگاه نقش دارند." />
      <div className="mb-5 overflow-x-auto"><Segmented value={tab} onChange={setTab} options={[['roles', 'نقش‌ها'], ['matrix', 'ماتریس دسترسی'], ['staff', 'کارکنان']] as const} /></div>
      {isLoading ? <Skeleton className="h-72" /> : tab === 'roles' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROLES.map((r) => (
            <Card key={r.key} className="p-4 sm:p-5">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><r.icon className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><h3 className="font-bold">{r.title}</h3><span className="text-xl font-bold tabular-nums text-primary">{fa(count(r.key))}</span></div>
                  <Badge tone="muted" className="mt-1">{r.panel}</Badge></div>
              </div>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{r.desc}</p>
              <p className="mt-2 text-xs text-muted-foreground">{fa(PERMS.filter((p) => p[2].includes(r.key)).length)} مجوز</p>
            </Card>
          ))}
        </div>
      ) : tab === 'matrix' ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-muted/50"><tr><th className="p-3 text-right font-medium">مجوز</th>{ROLES.map((r) => <th key={r.key} className="p-3 text-center text-xs font-medium">{r.title}</th>)}</tr></thead>
              <tbody>{PERMS.map(([k, l, rs]) => (
                <tr key={k} className="border-t"><td className="p-3">{l}</td>{ROLES.map((r) => <td key={r.key} className="p-3 text-center">{rs.includes(r.key) ? <Check className="mx-auto h-4 w-4 text-success" /> : <span className="text-muted-foreground/40">—</span>}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
        </Card>
      ) : (
        <Card>
          <CardHeader className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><CardTitle>کارکنان دارای نقش ({fa(staff.length)})</CardTitle><SearchInput value={q} onChange={setQ} placeholder="جستجوی نام، ایمیل یا موبایل" /></CardHeader>
          <CardContent className="space-y-2">
            {!staff.length && <EmptyState icon={ShieldCheck} title="کاربری یافت نشد" description="اعضای کمیته را از بخش «اعضای کمیته» اضافه کنید." />}
            {staff.map((u) => (
              <div key={u.id} className="flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3"><Avatar name={u.fullName} />
                  <div className="min-w-0"><div className="truncate font-medium">{u.fullName || 'بدون نام'}</div><div dir="ltr" className="truncate text-right text-xs text-muted-foreground">{u.email ?? (u.mobile && fa(u.mobile))}</div></div></div>
                <div className="flex flex-wrap items-center gap-1.5">{u.roles.map((r) => <Badge key={r} tone={r === 'committee_member' ? 'primary' : 'accent'}>{title(r)}</Badge>)}
                  <span className={cn('text-xs', u.status === 'active' ? 'text-success' : 'text-destructive')}>{u.status === 'active' ? 'فعال' : 'غیرفعال'}</span>
                  {u.lastLoginAt && <span className="text-xs text-muted-foreground">· آخرین ورود {jDate(u.lastLoginAt)}</span>}</div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </>
  );
}
