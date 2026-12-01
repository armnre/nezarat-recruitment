import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RESUME_LABELS, RESUME_SECTIONS, type ResumeSection } from '@nezarat/shared';
import { api } from '../../lib/api';
import { cn, fa } from '../../lib/format';
import type { ProfileResponse } from '../../lib/types';
import { Skeleton } from '../../components/ui';
import { PageTitle } from './ApplicantLayout';
import { ResumeSectionEditor } from './ResumeSectionEditor';
import { SECTION_HINTS, SECTION_ICONS } from './resumeIcons';

export default function ResumePage() {
  const [tab, setTab] = useState<ResumeSection>('publications');
  const { data, isLoading } = useQuery({ queryKey: ['profile'], queryFn: () => api<ProfileResponse>('/profile') });
  const total = data ? RESUME_SECTIONS.reduce((a, s) => a + data.resume[s].length, 0) : 0;
  const Icon = SECTION_ICONS[tab];

  return (
    <>
      <PageTitle title="رزومهٔ علمی" sub="سوابق علمی، پژوهشی، آموزشی و اجرایی خود را به‌صورت ساختارمند ثبت کنید. کمیته بر اساس همین اطلاعات امتیازدهی می‌کند." />
      <div className="grid gap-5 md:grid-cols-[250px_1fr]">
        <nav className="-mx-4 flex snap-x gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:overflow-visible md:px-0" aria-label="بخش‌های رزومه">
          <div className="hidden rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-4 text-primary-foreground shadow-card md:block">
            <div className="text-xs opacity-80">مجموع موارد ثبت‌شده</div><div className="mt-1 text-3xl font-bold tabular-nums">{fa(total)}</div>
          </div>
          {RESUME_SECTIONS.map((s) => {
            const I = SECTION_ICONS[s], on = tab === s;
            return (
              <button key={s} onClick={() => setTab(s)}
                className={cn('flex shrink-0 snap-start items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all', on ? 'bg-primary text-primary-foreground shadow-md shadow-primary/20' : 'border bg-card hover:border-primary/30 hover:bg-secondary/40')}>
                <I className="h-4 w-4 shrink-0" /><span className="flex-1 text-right">{RESUME_LABELS[s]}</span>
                <span className={cn('min-w-6 rounded-full px-2 text-center text-xs tabular-nums', on ? 'bg-primary-foreground/20' : 'bg-muted')}>{fa(data?.resume[s].length ?? 0)}</span>
              </button>
            );
          })}
        </nav>
        <section key={tab} className="animate-in rounded-2xl border bg-card shadow-card">
          <header className="flex items-center gap-3 border-b px-4 py-3.5 sm:px-6">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-[18px] w-[18px]" /></span>
            <div><h2 className="text-[15px] font-bold">{RESUME_LABELS[tab]}</h2><p className="text-xs text-muted-foreground">{SECTION_HINTS[tab]}</p></div>
          </header>
          <div className="p-4 sm:p-6">{isLoading || !data ? <Skeleton className="h-32" /> : <ResumeSectionEditor section={tab} items={data.resume[tab]} />}</div>
        </section>
      </div>
    </>
  );
}
