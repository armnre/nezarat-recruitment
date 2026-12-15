import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { DEGREE_LABELS, toLatinDigits } from '@nezarat/shared';
import { api } from '../../../lib/api';
import type { OrgHead, OrgProgram } from '../../../lib/types';
import { Alert, Button, Field, Input, Select } from '../../../components/ui';
import { Dialog } from '../../../components/dialog';
import { toast } from '../../../components/toast';
import { errMsg } from './shared';

/** افزودن/ویرایش رشته در یک گروه آموزشی. */
export function ProgramDialog({ open, onOpenChange, departmentId, departmentName, program }: {
  open: boolean; onOpenChange: (v: boolean) => void; departmentId: string; departmentName: string; program?: OrgProgram;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(''); const [degree, setDegree] = useState('bachelor'); const [active, setActive] = useState(true); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setName(program?.name ?? ''); setDegree(program?.degree ?? 'bachelor'); setActive(program?.active ?? true); setErr(''); } }, [open, program]);
  const save = useMutation({
    mutationFn: () => api(program ? `/admin/programs/${program.id}` : '/admin/programs', { method: program ? 'PUT' : 'POST', body: { departmentId, name, degree, active } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org'] }); toast.success(program ? 'رشته ویرایش شد' : 'رشته افزوده شد'); onOpenChange(false); },
    onError: (e) => setErr(errMsg(e)),
  });
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={program ? 'ویرایش رشته' : 'افزودن رشته'} description={departmentName}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        {err && <Alert tone="error">{err}</Alert>}
        <Field label="نام رشته" required><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً مهندسی عمران" autoFocus /></Field>
        <Field label="مقطع" required><Select value={degree} onChange={(e) => setDegree(e.target.value)}>{Object.entries(DEGREE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select></Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="h-4 w-4 accent-primary" />رشته فعال است (در تعریف فراخوان قابل انتخاب باشد)</label>
        <div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button><Button type="submit" loading={save.isPending}>ذخیره</Button></div>
      </form>
    </Dialog>
  );
}

/** انتصاب رئیس دانشکده یا مدیر گروه (با شمارهٔ همراه؛ حساب در صورت نبود ساخته می‌شود). */
export function HeadDialog({ open, onOpenChange, kind, id, title, head }: {
  open: boolean; onOpenChange: (v: boolean) => void; kind: 'faculty' | 'department'; id: string; title: string; head: OrgHead;
}) {
  const qc = useQueryClient();
  const [mobile, setMobile] = useState(''); const [fullName, setFullName] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setMobile(head?.mobile ?? ''); setFullName(head?.fullName ?? ''); setErr(''); } }, [open, head]);
  const done = (msg: string) => { qc.invalidateQueries({ queryKey: ['org'] }); qc.invalidateQueries({ queryKey: ['admin-roles'] }); toast.success(msg); onOpenChange(false); };
  const save = useMutation({ mutationFn: () => api('/admin/org/heads', { method: 'POST', body: { kind, id, mobile: toLatinDigits(mobile), fullName } }), onSuccess: () => done('انتصاب ثبت شد'), onError: (e) => setErr(errMsg(e)) });
  const remove = useMutation({ mutationFn: () => api(`/admin/org/heads/${kind}/${id}`, { method: 'DELETE' }), onSuccess: () => done('انتصاب لغو شد'), onError: (e) => setErr(errMsg(e)) });
  const roleTitle = kind === 'faculty' ? 'رئیس دانشکده' : 'مدیر گروه';
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={`تعیین ${roleTitle}`} description={title}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        {err && <Alert tone="error">{err}</Alert>}
        <Alert tone="info">{roleTitle} با ورود پیامکی به «پنل بررسی» دسترسی دارد و فقط پرونده‌های {kind === 'faculty' ? 'همهٔ گروه‌های این دانشکده' : 'این گروه'} را می‌بیند.</Alert>
        <Field label="نام و نام خانوادگی" required><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
        <Field label="شمارهٔ همراه" required><Input dir="ltr" inputMode="numeric" placeholder="09xxxxxxxxx" value={mobile} onChange={(e) => setMobile(e.target.value)} /></Field>
        <div className="flex flex-wrap justify-between gap-2">
          {head ? <Button type="button" variant="ghost" className="text-destructive" loading={remove.isPending} onClick={() => remove.mutate()}>لغو انتصاب فعلی</Button> : <span />}
          <div className="flex gap-2"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button><Button type="submit" loading={save.isPending}>ثبت</Button></div>
        </div>
      </form>
    </Dialog>
  );
}
