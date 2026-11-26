import { ResponsiveTable } from '../../components/ResponsiveTable';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, UserPlus } from 'lucide-react';
import { api } from '../../lib/api';
import { fa, jDate } from '../../lib/format';
import { Badge, Button, Card, EmptyState, Skeleton } from '../../components/ui';
import { PageTitle } from '../applicant/ApplicantLayout';
import { isExpired, PLAN_LABELS, type TenantRow } from './types';
import TenantDialog from './TenantDialog';
import TenantAdminDialog from './TenantAdminDialog';

function Usage({ used, max }: { used: number; max: number }) {
  const pct = Math.min(100, Math.round((used / max) * 100));
  return (
    <div className="min-w-24">
      <div className="text-xs">{fa(used)} / {fa(max)}</div>
      <div className="mt-1 h-1.5 rounded bg-muted"><div className={`h-1.5 rounded transition-all ${pct >= 90 ? 'bg-destructive' : pct >= 70 ? 'bg-warning' : 'bg-primary'}`} style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export default function TenantsPage() {
  const q = useQuery({ queryKey: ['platform-tenants'], queryFn: () => api<TenantRow[]>('/platform/tenants') });
  const [edit, setEdit] = useState<TenantRow | null | 'new'>(null);
  const [adminFor, setAdminFor] = useState<TenantRow | null>(null);
  return (
    <>
      <PageTitle title="دانشگاه‌ها و اشتراک" sub="افزودن دانشگاه جدید، دامنه، پلن و سقف‌های مصرف." action={<Button onClick={() => setEdit('new')}><Plus className="h-4 w-4" />دانشگاه جدید</Button>} />
      <Card className="overflow-x-auto">
        {q.isLoading ? <div className="p-5"><Skeleton className="h-48" /></div> : (
          <ResponsiveTable><table className="data-table min-w-[820px]">
            <thead><tr>
              <th>دانشگاه</th><th>دامنه</th><th>پلن</th>
              <th>متقاضی</th><th>فراخوان</th><th>پایان اشتراک</th><th>وضعیت</th><th />
            </tr></thead>
            <tbody>
              {!q.data?.length && <tr><td colSpan={8}><EmptyState title="هنوز دانشگاهی ثبت نشده است" action={<Button size="sm" onClick={() => setEdit('new')}><Plus className="h-4 w-4" />افزودن دانشگاه</Button>} /></td></tr>}
              {q.data?.map((t) => (
                <tr key={t.id}>
                  <td><div className="font-medium">{t.name}</div><div dir="ltr" className="text-right text-xs text-muted-foreground">{t.slug}</div></td>
                  <td dir="ltr" className="text-right text-xs">{t.hostname ?? '—'}</td>
                  <td>{PLAN_LABELS[t.plan]}</td>
                  <td><Usage used={t.applicants} max={t.maxApplicants} /></td>
                  <td><Usage used={t.calls} max={t.maxCalls} /></td>
                  <td className={isExpired(t.subscriptionEndsAt) ? 'text-destructive' : ''}>{t.subscriptionEndsAt ? jDate(t.subscriptionEndsAt) : 'نامحدود'}</td>
                  <td><Badge tone={t.status === 'active' && !isExpired(t.subscriptionEndsAt) ? 'success' : 'destructive'}>{t.status !== 'active' ? 'تعلیق' : isExpired(t.subscriptionEndsAt) ? 'منقضی' : 'فعال'}</Badge></td>
                  <td className="whitespace-nowrap text-left">
                    <Button variant="ghost" size="sm" onClick={() => setAdminFor(t)} title="افزودن مدیر" aria-label="افزودن مدیر"><UserPlus className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="sm" onClick={() => setEdit(t)} title="ویرایش" aria-label="ویرایش"><Pencil className="h-4 w-4" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></ResponsiveTable>
        )}
      </Card>
      {edit && <TenantDialog tenant={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
      {adminFor && <TenantAdminDialog tenant={adminFor} onClose={() => setAdminFor(null)} />}
    </>
  );
}
