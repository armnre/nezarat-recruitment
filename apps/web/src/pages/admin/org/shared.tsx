import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { DEGREE_LABELS, type DegreeKey } from '@nezarat/shared';
import { api, ApiError } from '../../../lib/api';
import { Button, Input } from '../../../components/ui';
import { toast } from '../../../components/toast';
import { ConfirmDialog } from '../../../components/dialog';

export const degreeLabel = (d: string) => DEGREE_LABELS[d as DegreeKey] ?? d;
export const DEGREE_ORDER = Object.keys(DEGREE_LABELS);
export const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'خطا در ارتباط با سرور');
export const fa = (n: number) => n.toLocaleString('fa-IR');

/** نام قابل ویرایش + حذف با تأیید؛ در حالت فقط‌خواندنی فقط نام را نشان می‌دهد. */
export function EditableName({ name, onRename, onDelete, readOnly, className, deleteLabel }: {
  name: string; readOnly?: boolean; className?: string; deleteLabel?: string;
  onRename: (v: string) => Promise<unknown>; onDelete: () => Promise<unknown>;
}) {
  const qc = useQueryClient();
  const [edit, setEdit] = useState(false); const [v, setV] = useState(name); const [del, setDel] = useState(false);
  const done = () => { qc.invalidateQueries({ queryKey: ['org'] }); qc.invalidateQueries({ queryKey: ['org-chart'] }); };
  const rename = useMutation({ mutationFn: () => onRename(v.trim()), onSuccess: () => { setEdit(false); done(); toast.success('نام ویرایش شد'); }, onError: (e) => toast.error(errMsg(e)) });
  const remove = useMutation({ mutationFn: onDelete, onSuccess: () => { setDel(false); done(); toast.success(`«${name}» حذف شد`); }, onError: (e) => { setDel(false); toast.error(errMsg(e)); } });
  if (readOnly) return <span className={className}>{name}</span>;
  if (edit) return (
    <form className="flex min-w-0 flex-1 items-center gap-1" onSubmit={(e) => { e.preventDefault(); if (v.trim()) rename.mutate(); }}>
      <Input className="h-8" value={v} onChange={(e) => setV(e.target.value)} autoFocus />
      <button type="submit" aria-label="ذخیره" className="rounded p-1.5 hover:bg-muted"><Check className="h-4 w-4" /></button>
      <button type="button" onClick={() => { setEdit(false); setV(name); }} aria-label="انصراف" className="rounded p-1.5 hover:bg-muted"><X className="h-4 w-4" /></button>
    </form>
  );
  return (
    <span className="group inline-flex min-w-0 items-center gap-1">
      <span className={className}>{name}</span>
      <button onClick={() => setEdit(true)} aria-label="ویرایش" className="rounded p-1 text-muted-foreground opacity-60 hover:bg-muted group-hover:opacity-100"><Pencil className="h-3.5 w-3.5" /></button>
      <button onClick={() => setDel(true)} aria-label="حذف" className="rounded p-1 text-muted-foreground opacity-60 hover:bg-muted hover:text-destructive group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
      <ConfirmDialog open={del} onOpenChange={setDel} title={deleteLabel ?? 'حذف'} description={`«${name}» حذف شود؟`} confirmText="حذف" loading={remove.isPending} onConfirm={() => remove.mutate()} />
    </span>
  );
}

export function AddInline({ placeholder, onAdd }: { placeholder: string; onAdd: (name: string) => Promise<unknown> }) {
  const qc = useQueryClient(); const [v, setV] = useState('');
  const m = useMutation({ mutationFn: () => onAdd(v.trim()), onSuccess: () => { toast.success(`«${v.trim()}» افزوده شد`); setV(''); qc.invalidateQueries({ queryKey: ['org'] }); qc.invalidateQueries({ queryKey: ['org-chart'] }); }, onError: (e) => toast.error(errMsg(e)) });
  return (
    <form className="flex min-w-0 gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) m.mutate(); }}>
      <Input className="h-9" placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} />
      <Button size="sm" variant="outline" loading={m.isPending} type="submit"><Plus className="h-4 w-4" />افزودن</Button>
    </form>
  );
}

export const orgApi = {
  addFaculty: (name: string) => api('/admin/org', { method: 'POST', body: { name } }),
  addDepartment: (facultyId: string, name: string) => api('/admin/org', { method: 'POST', body: { name, facultyId } }),
  rename: (kind: 'faculty' | 'department', id: string, name: string) => api(`/admin/org/${kind}/${id}`, { method: 'PUT', body: { name } }),
  remove: (kind: 'faculty' | 'department', id: string) => api(`/admin/org/${kind}/${id}`, { method: 'DELETE' }),
};
