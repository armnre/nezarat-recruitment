import { ResponsiveTable } from '../../components/ResponsiveTable';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '../../lib/api';
import { fa, jDate } from '../../lib/format';
import { Alert, Avatar, Badge, Button, Card, EmptyState, Pager, SearchInput, Select, Skeleton } from '../../components/ui';
import { PageTitle } from '../applicant/ApplicantLayout';
import { ROLE_LABELS, type PlatformUser, type TenantRow } from './types';

export default function PlatformUsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState(''); const [tenantId, setTenantId] = useState(''); const [page, setPage] = useState(0);
  const [q, setQ] = useState('');
  useEffect(() => { const t = setTimeout(() => setQ(search.trim()), 350); return () => clearTimeout(t); }, [search]);
  const PER = 50;
  const tenants = useQuery({ queryKey: ['platform-tenants'], queryFn: () => api<TenantRow[]>('/platform/tenants') });
  const users = useQuery({
    queryKey: ['platform-users', q, tenantId, page],
    queryFn: () => api<PlatformUser[]>(`/platform/users?limit=${PER}&offset=${page * PER}${q ? `&search=${encodeURIComponent(q)}` : ''}${tenantId ? `&tenantId=${tenantId}` : ''}`),
  });
  const toggle = useMutation({
    mutationFn: (u: PlatformUser) => api(`/platform/users/${u.id}`, { method: 'PATCH', body: { status: u.status === 'active' ? 'suspended' : 'active' } }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['platform-users'] }),
  });
  return (
    <>
      <PageTitle title="کاربران" sub="همهٔ کاربران دانشگاه‌ها؛ جست‌وجو و تعلیق حساب." />
      <Card className="overflow-hidden">
        {toggle.error && <div className="p-4 pb-0"><Alert tone="error">{toggle.error instanceof ApiError ? toggle.error.message : 'خطا'}</Alert></div>}
        <div className="flex flex-wrap gap-3 border-b p-4">
          <SearchInput placeholder="نام، موبایل یا ایمیل…" value={search} onChange={(v) => { setSearch(v); setPage(0); }} />
          <Select className="w-full sm:w-56" value={tenantId} onChange={(e) => { setTenantId(e.target.value); setPage(0); }}>
            <option value="">همهٔ دانشگاه‌ها</option>{tenants.data?.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        </div>
        <div className="overflow-x-auto">
          {users.isLoading ? <div className="p-5"><Skeleton className="h-48" /></div> : (
            <ResponsiveTable><table className="data-table min-w-[760px]">
              <thead><tr><th>کاربر</th><th>دانشگاه</th><th>نقش‌ها</th><th>آخرین ورود</th><th>وضعیت</th><th /></tr></thead>
              <tbody>
                {!users.data?.length && <tr><td colSpan={6}><EmptyState title="کاربری یافت نشد" description="عبارت جستجو یا فیلتر دانشگاه را تغییر دهید." /></td></tr>}
                {users.data?.map((u) => (
                  <tr key={u.id}>
                    <td><div className="flex items-center gap-3"><Avatar name={u.fullName} /><div><div className="font-medium">{u.fullName || '—'}</div><div dir="ltr" className="text-right text-xs text-muted-foreground">{u.mobile ? fa(u.mobile) : u.email}</div></div></div></td>
                    <td>{u.tenantName ?? 'پلتفرم'}</td>
                    <td className="text-xs">{u.roles.map((r) => ROLE_LABELS[r] ?? r).join('، ') || '—'}</td>
                    <td className="text-xs text-muted-foreground">{u.lastLoginAt ? jDate(u.lastLoginAt, true) : '—'}</td>
                    <td><Badge tone={u.status === 'active' ? 'success' : 'destructive'}>{u.status === 'active' ? 'فعال' : 'تعلیق'}</Badge></td>
                    <td className="text-left"><Button size="sm" variant={u.status === 'active' ? 'outline' : 'default'} loading={toggle.isPending && toggle.variables?.id === u.id} onClick={() => toggle.mutate(u)}>{u.status === 'active' ? 'تعلیق' : 'فعال‌سازی'}</Button></td>
                  </tr>
                ))}
              </tbody>
            </table></ResponsiveTable>
          )}
        </div>
        <Pager page={page} per={PER} count={users.data?.length} onChange={setPage} />
      </Card>
    </>
  );
}
