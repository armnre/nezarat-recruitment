import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { jDate } from '../../lib/format';
import { Alert, Badge, Button, Card, CardContent, EmptyState, PageTitle, Segmented, Skeleton, Textarea } from '../../components/ui';
import { Dialog } from '../../components/dialog';
import { toast } from '../../components/toast';

type Row = { id: string; applicationId: string; body: string; status: 'open' | 'accepted' | 'rejected'; response: string | null; createdAt: string; respondedAt: string | null; applicantName: string; callTitle: string };
const LABEL = { open: ['در انتظار رسیدگی', 'warning'], accepted: ['پذیرفته', 'success'], rejected: ['رد شده', 'destructive'] } as const;

export default function AppealsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['appeals'], queryFn: () => api<Row[]>('/admin/appeals') });
  const [tab, setTab] = useState<'open' | 'done'>('open');
  const [sel, setSel] = useState<{ row: Row; decision: 'accepted' | 'rejected' } | null>(null);
  const [resp, setResp] = useState('');
  const [err, setErr] = useState('');
  const m = useMutation({
    mutationFn: () => api(`/admin/appeals/${sel!.row.id}/decide`, { method: 'POST', body: { decision: sel!.decision, response: resp } }),
    onSuccess: () => { toast.success('نتیجهٔ رسیدگی ثبت و به متقاضی اطلاع داده شد'); setSel(null); setResp(''); setErr(''); ['appeals', 'applications', 'admin-stats'].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); },
    onError: (e) => setErr(e instanceof ApiError ? e.message : 'خطا'),
  });
  const rows = (data ?? []).filter((r) => (tab === 'open' ? r.status === 'open' : r.status !== 'open'));
  return (
    <div>
      <PageTitle title="اعتراض‌ها" sub="رسیدگی به اعتراض متقاضیان به نتیجهٔ پرونده. پذیرش اعتراض، پرونده را برای بازبینی به کمیته برمی‌گرداند." />
      <div className="mb-4 overflow-x-auto"><Segmented value={tab} onChange={setTab} options={[['open', `در انتظار (${(data ?? []).filter((r) => r.status === 'open').length})`], ['done', 'رسیدگی‌شده']] as const} /></div>
      {isLoading ? <Skeleton className="h-64" /> : !rows.length ? <EmptyState icon={Inbox} title="اعتراضی نیست" description={tab === 'open' ? 'اعتراض در انتظار رسیدگی وجود ندارد.' : 'هنوز اعتراضی رسیدگی نشده است.'} /> : (
        <div className="space-y-3">
          {rows.map((r) => (
            <Card key={r.id}>
              <CardContent className="space-y-3 pt-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0"><Link to={`/admin/applications/${r.applicationId}`} className="font-bold hover:text-primary">{r.applicantName}</Link><p className="truncate text-xs text-muted-foreground">{r.callTitle} · {jDate(r.createdAt, true)}</p></div>
                  <Badge tone={LABEL[r.status][1]}>{LABEL[r.status][0]}</Badge>
                </div>
                <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-7">{r.body}</p>
                {r.response && <p className="text-sm"><b>پاسخ:</b> {r.response}</p>}
                {r.status === 'open' && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => setSel({ row: r, decision: 'accepted' })}>پذیرش و ارجاع به کمیته</Button>
                    <Button size="sm" variant="destructive" onClick={() => setSel({ row: r, decision: 'rejected' })}>رد اعتراض</Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      <Dialog open={!!sel} onOpenChange={() => setSel(null)} title={sel?.decision === 'accepted' ? 'پذیرش اعتراض' : 'رد اعتراض'} description="این پاسخ برای متقاضی نمایش داده و پیامک می‌شود.">
        <div className="space-y-4">
          <Textarea rows={4} value={resp} onChange={(e) => setResp(e.target.value)} placeholder="پاسخ به متقاضی" />
          {err && <Alert tone="error">{err}</Alert>}
          <Button className="w-full" variant={sel?.decision === 'rejected' ? 'destructive' : 'default'} disabled={resp.trim().length < 5} loading={m.isPending} onClick={() => m.mutate()}>ثبت نتیجه</Button>
        </div>
      </Dialog>
    </div>
  );
}
