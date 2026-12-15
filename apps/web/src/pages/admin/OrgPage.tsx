import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, GraduationCap, Network, Users } from 'lucide-react';
import { api } from '../../lib/api';
import { isAdmin, useMe } from '../../lib/auth';
import type { OrgFaculty } from '../../lib/types';
import { Card, EmptyState, SearchInput, Segmented, Skeleton, StatCard } from '../../components/ui';
import { PageTitle } from '../applicant/ApplicantLayout';
import { AddInline, orgApi } from './org/shared';
import { FacultyCard } from './org/AcademicStructure';
import { OrgChart } from './org/OrgChart';

/** دانشکده‌ها ← گروه‌های آموزشی ← رشته‌ها، مسئولان، و نمودار سازمانی دانشگاه. */
export default function OrgPage() {
  const { data: me } = useMe();
  const readOnly = !isAdmin(me?.roles);
  const { data, isLoading } = useQuery({ queryKey: ['org'], queryFn: () => api<OrgFaculty[]>('/org') });
  const [tab, setTab] = useState<'academic' | 'chart'>('academic');
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const s = q.trim();
    if (!s || !data) return data ?? [];
    return data.map((f) => ({
      ...f,
      departments: f.departments.map((d) => ({ ...d, programs: d.programs.filter((p) => p.name.includes(s) || d.name.includes(s) || f.name.includes(s)) }))
        .filter((d) => d.programs.length || d.name.includes(s) || f.name.includes(s)),
    })).filter((f) => f.departments.length || f.name.includes(s));
  }, [data, q]);
  const deptCount = data?.reduce((a, f) => a + f.departments.length, 0) ?? 0;
  const progCount = data?.reduce((a, f) => a + f.departments.reduce((b, d) => b + d.programs.length, 0), 0) ?? 0;

  return (
    <div>
      <PageTitle title="ساختار دانشگاه" sub="دانشکده‌ها، گروه‌های آموزشی، رشته‌ها و نمودار سازمانی؛ مبنای تعریف فراخوان و دسترسی رئیس دانشکده و مدیر گروه" />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="دانشکده" value={(data?.length ?? 0).toLocaleString('fa-IR')} icon={Building2} />
        <StatCard label="گروه آموزشی" value={deptCount.toLocaleString('fa-IR')} icon={Users} tone="accent" />
        <StatCard label="رشته / مقطع" value={progCount.toLocaleString('fa-IR')} icon={GraduationCap} tone="success" />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented value={tab} onChange={setTab} options={[['academic', <span key="a" className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4" />دانشکده‌ها و رشته‌ها</span>], ['chart', <span key="c" className="inline-flex items-center gap-1.5"><Network className="h-4 w-4" />نمودار سازمانی</span>]] as const} />
        {tab === 'academic' && <SearchInput className="w-full sm:w-72" value={q} onChange={setQ} placeholder="جستجوی رشته، گروه یا دانشکده" />}
      </div>
      {tab === 'chart' ? <OrgChart readOnly={readOnly} /> : (
        <>
          {!readOnly && <Card className="mb-4 p-3 sm:p-4"><AddInline placeholder="نام دانشکدهٔ جدید" onAdd={orgApi.addFaculty} /></Card>}
          {isLoading ? <Skeleton className="h-64" /> : !filtered.length ? (
            <Card><EmptyState icon={Building2} title={q ? 'نتیجه‌ای یافت نشد' : 'هنوز دانشکده‌ای ثبت نشده است'} description={q ? undefined : 'ابتدا یک دانشکده اضافه کنید، سپس گروه‌ها و رشته‌های آن را تعریف کنید.'} /></Card>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">{filtered.map((f, i) => <FacultyCard key={f.id} f={f} index={i} readOnly={readOnly} />)}</div>
          )}
        </>
      )}
    </div>
  );
}
