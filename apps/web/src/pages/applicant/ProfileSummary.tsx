import { Link } from 'react-router-dom';
import { BadgeCheck, BookOpen, GraduationCap, HeartHandshake, IdCard, MapPinned, Pencil, Printer } from 'lucide-react';
import { RESUME_LABELS, RESUME_SECTIONS } from '@nezarat/shared';
import { fa, jDate } from '../../lib/format';
import type { ProfileResponse } from '../../lib/types';
import { Avatar, Button } from '../../components/ui';
import { optionLabel, RESUME_FIELDS } from './resumeFields';

function Block({ icon: Icon, title, onEdit, children }: { icon: typeof IdCard; title: string; onEdit?: () => void; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border bg-card shadow-card">
      <header className="flex items-center gap-3 border-b px-4 py-3 sm:px-6">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-[18px] w-[18px]" /></span>
        <h2 className="flex-1 text-[15px] font-bold">{title}</h2>
        {onEdit && <Button size="sm" variant="outline" className="rounded-lg print:hidden" onClick={onEdit}><Pencil className="h-3.5 w-3.5" />ویرایش</Button>}
      </header>
      <div className="p-4 sm:p-6">{children}</div>
    </section>
  );
}

function Rows({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-baseline justify-between gap-3 border-b border-dashed pb-2.5 last:border-0 sm:block sm:border-0 sm:pb-0">
          <dt className="shrink-0 text-xs text-muted-foreground">{k}</dt>
          <dd className="mt-0.5 break-words text-left text-sm font-medium sm:text-right">{v || <span className="text-muted-foreground/60">—</span>}</dd>
        </div>
      ))}
    </dl>
  );
}

/** نمای کامل پرونده پس از تکمیل، با امکان ویرایش هر بخش. */
export function ProfileSummary({ data, onEdit }: { data: ProfileResponse; onEdit: (step: number) => void }) {
  const p = data.profile;
  const name = [p.firstName, p.lastName].filter(Boolean).join(' ');
  const edu = RESUME_FIELDS.education;
  const resumeCount = RESUME_SECTIONS.reduce((a, s) => a + data.resume[s].length, 0);
  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-2xl bg-sidebar p-5 text-white shadow-card sm:p-7">
        <div className="bg-grid absolute inset-0 opacity-40" /><div className="absolute -left-16 -top-20 h-64 w-64 rounded-full bg-primary/50 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar name={name} className="h-16 w-16 bg-accent text-xl text-accent-foreground" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-bold sm:text-2xl">{name || 'پروندهٔ من'}</h1>
            <p className="mt-1 text-sm text-white/70">{[p.city, p.province].filter(Boolean).join('، ')}</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-success/20 px-3 py-1 text-xs font-medium text-white"><BadgeCheck className="h-4 w-4" />پرونده کامل است</span>
          </div>
          <div className="grid grid-cols-2 gap-2 print:hidden sm:flex">
            <Button variant="accent" className="rounded-xl" onClick={() => onEdit(0)}><Pencil className="h-4 w-4" />ویرایش</Button>
            <Button variant="outline" className="rounded-xl border-white/20 bg-white/10 text-white hover:bg-white/20" onClick={() => window.print()}><Printer className="h-4 w-4" />چاپ</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {[['مدارک تحصیلی', data.resume.education.length], ['سوابق رزومه', resumeCount], ['فرزندان', p.family?.childrenCount ?? 0]].map(([l, v]) => (
          <div key={l} className="rounded-2xl border bg-card p-3 text-center shadow-card sm:p-4"><div className="text-xl font-bold tabular-nums text-primary sm:text-2xl">{fa(v as number)}</div><div className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">{l}</div></div>
        ))}
      </div>

      <Block icon={IdCard} title="اطلاعات هویتی" onEdit={() => onEdit(0)}>
        <Rows rows={[['نام و نام خانوادگی', name], ['نام پدر', p.fatherName], ['کد ملی', p.nationalCode && <span dir="ltr" className="tabular-nums">{fa(p.nationalCode)}</span>],
          ['تاریخ تولد', p.birthDate && jDate(p.birthDate)], ['جنسیت', p.gender === 'male' ? 'مرد' : p.gender === 'female' ? 'زن' : '']]} />
      </Block>
      <Block icon={MapPinned} title="تماس و نشانی" onEdit={() => onEdit(0)}>
        <Rows rows={[['ایمیل', p.email && <span dir="ltr">{p.email}</span>], ['استان / شهر', [p.province, p.city].filter(Boolean).join(' / ')], ['نشانی', p.address]]} />
      </Block>
      <Block icon={GraduationCap} title="سوابق تحصیلی" onEdit={() => onEdit(1)}>
        {data.resume.education.length ? (
          <ul className="space-y-2.5">
            {data.resume.education.map((it) => (
              <li key={it.id} className="flex items-start gap-3 rounded-xl bg-muted/40 p-3">
                <span className="mt-0.5 rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">{optionLabel(edu[0], it.degree)}</span>
                <div className="min-w-0 flex-1 text-sm"><div className="font-semibold">{it.field}</div><div className="text-xs text-muted-foreground">{[it.university, it.endDate && jDate(String(it.endDate)), it.gpa && `معدل ${fa(it.gpa)}`].filter(Boolean).join(' · ')}</div></div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">مدرکی ثبت نشده است.</p>}
      </Block>
      <Block icon={HeartHandshake} title="اطلاعات خانوادگی" onEdit={() => onEdit(2)}>
        <Rows rows={[['وضعیت تأهل', p.maritalStatus === 'married' ? 'متأهل' : p.maritalStatus === 'single' ? 'مجرد' : ''], ...(p.maritalStatus === 'married' ? [['نام همسر', p.family?.spouseName] as [string, React.ReactNode]] : []), ['تعداد فرزندان', fa(p.family?.childrenCount ?? 0)]]} />
      </Block>
      <Block icon={BookOpen} title="رزومهٔ علمی">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {RESUME_SECTIONS.filter((s) => s !== 'education').map((s) => (
            <div key={s} className="flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm"><span className="truncate">{RESUME_LABELS[s]}</span><span className="font-bold tabular-nums text-primary">{fa(data.resume[s].length)}</span></div>
          ))}
        </div>
        <Link to="/applicant/resume" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline print:hidden"><Pencil className="h-3.5 w-3.5" />ویرایش رزومه</Link>
      </Block>
    </div>
  );
}
