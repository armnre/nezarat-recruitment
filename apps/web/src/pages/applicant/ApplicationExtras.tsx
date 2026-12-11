import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, MapPin, Scale } from 'lucide-react';
import { api, ApiError } from '../../lib/api';
import { jDate } from '../../lib/format';
import { Alert, Badge, Button, Card, CardContent, CardHeader, CardTitle, Textarea } from '../../components/ui';
import { toast } from '../../components/toast';

export function InterviewCard({ at, location }: { at: string; location: string | null }) {
  return (
    <Card className="mb-5 border-primary/30 bg-primary/5">
      <CardContent className="flex flex-col gap-3 pt-5 sm:flex-row sm:items-center sm:gap-8">
        <p className="font-bold text-primary">دعوت به مصاحبه</p>
        <p className="flex items-center gap-2 text-sm"><CalendarClock className="h-4 w-4 text-primary" />{jDate(at, true)}</p>
        {location && <p className="flex min-w-0 items-center gap-2 text-sm"><MapPin className="h-4 w-4 shrink-0 text-primary" /><span className="min-w-0 break-words">{location}</span></p>}
      </CardContent>
    </Card>
  );
}

type AppealInfo = { appeal: { status: 'open' | 'accepted' | 'rejected'; body: string; response: string | null; createdAt: string } | null; canAppeal: boolean; deadline: string | null };
const LABEL = { open: ['در حال بررسی', 'warning'], accepted: ['پذیرفته شد', 'success'], rejected: ['رد شد', 'destructive'] } as const;

export function AppealCard({ applicationId }: { applicationId: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['appeal', applicationId], queryFn: () => api<AppealInfo>(`/applications/${applicationId}/appeal`) });
  const [body, setBody] = useState('');
  const [err, setErr] = useState('');
  const m = useMutation({
    mutationFn: () => api(`/applications/${applicationId}/appeal`, { method: 'POST', body: { body } }),
    onSuccess: () => { toast.success('اعتراض شما ثبت شد'); setErr(''); qc.invalidateQueries({ queryKey: ['appeal', applicationId] }); },
    onError: (e) => setErr(e instanceof ApiError ? e.message : 'خطا در ثبت اعتراض'),
  });
  if (!q.data || (!q.data.appeal && !q.data.canAppeal)) return null;
  const a = q.data.appeal;
  return (
    <Card className="mb-5">
      <CardHeader><CardTitle className="flex items-center gap-2"><Scale className="h-4 w-4 text-primary" />اعتراض به نتیجه</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {a ? (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm"><Badge tone={LABEL[a.status][1]}>{LABEL[a.status][0]}</Badge><span className="text-muted-foreground">ثبت در {jDate(a.createdAt, true)}</span></div>
            <p className="whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm leading-7">{a.body}</p>
            {a.response && <Alert tone={a.status === 'accepted' ? 'success' : 'info'}><b>پاسخ دانشگاه:</b> {a.response}</Alert>}
          </>
        ) : (
          <>
            <p className="text-sm leading-7 text-muted-foreground">اگر به نتیجه اعتراض دارید، دلایل و مستندات خود را بنویسید. مهلت ثبت اعتراض تا {jDate(q.data.deadline!)} است و فقط یک بار امکان‌پذیر است.</p>
            <Textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="دلایل اعتراض (حداقل ۲۰ نویسه)" />
            {err && <Alert tone="error">{err}</Alert>}
            <Button disabled={body.trim().length < 20} loading={m.isPending} onClick={() => m.mutate()}>ثبت اعتراض</Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
