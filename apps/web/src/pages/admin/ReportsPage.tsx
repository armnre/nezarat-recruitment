import { ResponsiveTable } from '../../components/ResponsiveTable';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet, FileText, FileDown } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { fa, jDate } from '../../lib/format';
import type { AdminCallRow, AuditRow } from '../../lib/types';
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Pager, Select, Skeleton } from '../../components/ui';
import { PageTitle } from '../applicant/ApplicantLayout';

const ACTIONS: Record<string, string> = {
  'application.status': 'تغییر وضعیت پرونده', 'evaluation.score': 'ثبت/تغییر امتیاز', 'evaluation.comment': 'ثبت نظر داور', 'evaluation.submit': 'ارسال ارزیابی',
  'evaluation.finalize': 'ثبت امتیاز نهایی', 'committee.assign': 'تخصیص داور', 'committee.unassign': 'حذف تخصیص', 'dossier.view': 'مشاهدهٔ پرونده',
  'call.create': 'ایجاد فراخوان', 'call.update': 'ویرایش فراخوان', 'call.status': 'تغییر وضعیت فراخوان', 'call.delete': 'حذف فراخوان',
  'member.add': 'افزودن عضو کمیته', 'member.update': 'ویرایش عضو کمیته', 'report.export': 'خروجی گزارش', 'template.save': 'ذخیرهٔ قالب پیام', 'template.delete': 'حذف قالب پیام', 'document.upload': 'بارگذاری مدرک', 'user.register': 'ثبت‌نام',
};
const ENTITIES: [string, string][] = [['', 'همه'], ['applications', 'پرونده‌ها'], ['evaluation_scores', 'امتیازها'], ['evaluations', 'ارزیابی‌ها'], ['committee_assignments', 'تخصیص‌ها'], ['calls', 'فراخوان‌ها'], ['committee_members', 'اعضا']];

export default function ReportsPage() {
  const calls = useQuery({ queryKey: ['admin-calls'], queryFn: () => api<AdminCallRow[]>('/admin/calls') });
  const [callId, setCallId] = useState(''); const [entity, setEntity] = useState(''); const [page, setPage] = useState(0);
  const [busy, setBusy] = useState<string | null>(null); const [err, setErr] = useState('');
  const PER = 50;
  const logs = useQuery({ queryKey: ['audit', entity, page], queryFn: () => api<AuditRow[]>(`/admin/audit?limit=${PER}&offset=${page * PER}${entity ? `&entity=${entity}` : ''}`) });
  const download = async (format: 'xlsx' | 'pdf' | 'csv') => {
    setBusy(format); setErr('');
    try {
      const blob = await api<Blob>(`/admin/reports/applications.${format}${callId ? `?callId=${callId}` : ''}`);
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = `applications.${format}`; a.click(); URL.revokeObjectURL(url);
    } catch (e) { setErr(e instanceof ApiError ? e.message : 'خطا در دریافت گزارش'); } finally { setBusy(null); }
  };
  return (
    <>
      <PageTitle title="گزارش و رویدادها" sub="خروجی رسمی پرونده‌ها و ردگیری کامل تغییرات سامانه" />
      <Card className="mb-5"><CardHeader><CardTitle>خروجی پرونده‌ها</CardTitle><p className="text-sm text-muted-foreground">فهرست پرونده‌ها را با فرمت Excel، PDF یا CSV دریافت کنید.</p></CardHeader><CardContent className="flex flex-wrap items-center gap-3">
        <Select className="w-full sm:w-64" value={callId} onChange={(e) => setCallId(e.target.value)}><option value="">همهٔ فراخوان‌ها</option>{(calls.data ?? []).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select>
        <Button onClick={() => download('xlsx')} loading={busy === 'xlsx'} disabled={!!busy}><FileSpreadsheet className="h-4 w-4" />Excel</Button>
        <Button variant="outline" onClick={() => download('pdf')} loading={busy === 'pdf'} disabled={!!busy}><FileText className="h-4 w-4" />PDF</Button>
        <Button variant="ghost" onClick={() => download('csv')} loading={busy === 'csv'} disabled={!!busy}><FileDown className="h-4 w-4" />CSV</Button>
        {err && <div className="w-full"><Alert tone="error">{err}</Alert></div>}
      </CardContent></Card>
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3"><CardTitle>رویدادنگار (Audit Log)</CardTitle>
          <Select className="w-44" value={entity} onChange={(e) => { setEntity(e.target.value); setPage(0); }}>{ENTITIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {logs.isLoading ? <div className="p-5"><Skeleton className="h-48" /></div> : (
            <ResponsiveTable><table className="data-table min-w-[680px]">
              <thead><tr><th>زمان</th><th>کاربر</th><th>رویداد</th><th>جزئیات</th></tr></thead>
              <tbody>
                {!logs.data?.length && <tr><td colSpan={4}><EmptyState title="رویدادی ثبت نشده است" /></td></tr>}
                {logs.data?.map((l) => (
                  <tr key={l.id}>
                    <td className="whitespace-nowrap text-xs text-muted-foreground">{jDate(l.createdAt, true)}</td>
                    <td>{l.actor || fa(l.actorMobile ?? '') || '—'}</td>
                    <td><Badge tone="primary">{ACTIONS[l.action] ?? l.action}</Badge></td>
                    <td className="max-w-xs"><code dir="ltr" className="block truncate text-[11px] text-muted-foreground" title={JSON.stringify({ before: l.before, after: l.after })}>{l.after ? JSON.stringify(l.after) : '—'}</code></td>
                  </tr>
                ))}
              </tbody>
            </table></ResponsiveTable>
          )}
          <Pager page={page} per={PER} count={logs.data?.length} onChange={setPage} />
        </CardContent>
      </Card>
    </>
  );
}
