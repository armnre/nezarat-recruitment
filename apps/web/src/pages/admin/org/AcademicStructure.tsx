import { useState } from 'react';
import { useQueryClient, useMutation } from '@tanstack/react-query';
import { BookOpen, Building2, ChevronDown, GraduationCap, Pencil, Plus, Trash2, UserRound } from 'lucide-react';
import type { OrgDepartment, OrgFaculty, OrgProgram } from '../../../lib/types';
import { api } from '../../../lib/api';
import { Badge, Button, Card, CardContent } from '../../../components/ui';
import { ConfirmDialog } from '../../../components/dialog';
import { toast } from '../../../components/toast';
import { AddInline, degreeLabel, DEGREE_ORDER, EditableName, errMsg, fa, orgApi } from './shared';
import { HeadDialog, ProgramDialog } from './dialogs';

function HeadChip({ kind, id, title, head, readOnly }: { kind: 'faculty' | 'department'; id: string; title: string; head: OrgDepartment['head']; readOnly: boolean }) {
  const [open, setOpen] = useState(false);
  const role = kind === 'faculty' ? 'رئیس دانشکده' : 'مدیر گروه';
  const body = <><UserRound className="h-3.5 w-3.5" /><span className="text-muted-foreground">{role}:</span><span className="font-medium">{head?.fullName || 'تعیین نشده'}</span></>;
  if (readOnly) return <span className="inline-flex items-center gap-1.5 text-xs">{body}</span>;
  return (
    <>
      <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-full border bg-background px-2.5 py-1 text-xs transition hover:border-primary/40 hover:bg-primary/5">{body}</button>
      <HeadDialog open={open} onOpenChange={setOpen} kind={kind} id={id} title={title} head={head} />
    </>
  );
}

function ProgramPill({ p, dept, readOnly }: { p: OrgProgram; dept: OrgDepartment; readOnly: boolean }) {
  const qc = useQueryClient();
  const [edit, setEdit] = useState(false); const [del, setDel] = useState(false);
  const remove = useMutation({ mutationFn: () => api(`/admin/programs/${p.id}`, { method: 'DELETE' }), onSuccess: () => { setDel(false); qc.invalidateQueries({ queryKey: ['org'] }); toast.success('رشته حذف شد'); }, onError: (e) => { setDel(false); toast.error(errMsg(e)); } });
  return (
    <span className={`group inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm ${p.active ? 'bg-card' : 'bg-muted text-muted-foreground line-through'}`}>
      {p.name}
      {!readOnly && <>
        <button onClick={() => setEdit(true)} aria-label="ویرایش رشته" className="rounded p-0.5 text-muted-foreground opacity-50 hover:text-primary group-hover:opacity-100"><Pencil className="h-3 w-3" /></button>
        <button onClick={() => setDel(true)} aria-label="حذف رشته" className="rounded p-0.5 text-muted-foreground opacity-50 hover:text-destructive group-hover:opacity-100"><Trash2 className="h-3 w-3" /></button>
        <ProgramDialog open={edit} onOpenChange={setEdit} departmentId={dept.id} departmentName={dept.name} program={p} />
        <ConfirmDialog open={del} onOpenChange={setDel} title="حذف رشته" description={`«${p.name} — ${degreeLabel(p.degree)}» حذف شود؟`} confirmText="حذف" loading={remove.isPending} onConfirm={() => remove.mutate()} />
      </>}
    </span>
  );
}

function DepartmentBlock({ d, readOnly }: { d: OrgDepartment; readOnly: boolean }) {
  const [open, setOpen] = useState(true); const [add, setAdd] = useState(false);
  const byDegree = DEGREE_ORDER.map((k) => [k, d.programs.filter((p) => p.degree === k)] as const).filter(([, ps]) => ps.length);
  return (
    <div className="rounded-xl border bg-muted/30 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(!open)} aria-label="باز/بستن" className="rounded p-1 hover:bg-muted"><ChevronDown className={`h-4 w-4 transition ${open ? '' : 'rotate-90'}`} /></button>
        <BookOpen className="h-4 w-4 text-primary" />
        <EditableName name={d.name} readOnly={readOnly} className="font-semibold" onRename={(v) => orgApi.rename('department', d.id, v)} onDelete={() => orgApi.remove('department', d.id)} />
        <Badge tone="muted">{fa(d.programs.length)} رشته</Badge>
        <div className="ms-auto"><HeadChip kind="department" id={d.id} title={d.name} head={d.head} readOnly={readOnly} /></div>
      </div>
      {open && (
        <div className="mt-3 space-y-3 pe-2 ps-8">
          {!byDegree.length && <p className="text-xs text-muted-foreground">رشته‌ای برای این گروه ثبت نشده است.</p>}
          {byDegree.map(([k, ps]) => (
            <div key={k}>
              <div className="mb-1.5 text-xs font-medium text-muted-foreground">{degreeLabel(k)}</div>
              <div className="flex flex-wrap gap-2">{ps.map((p) => <ProgramPill key={p.id} p={p} dept={d} readOnly={readOnly} />)}</div>
            </div>
          ))}
          {!readOnly && <Button size="sm" variant="outline" onClick={() => setAdd(true)}><Plus className="h-4 w-4" />افزودن رشته</Button>}
          {!readOnly && <ProgramDialog open={add} onOpenChange={setAdd} departmentId={d.id} departmentName={d.name} />}
        </div>
      )}
    </div>
  );
}

const ACCENTS = ['border-t-primary', 'border-t-accent', 'border-t-success', 'border-t-warning'];

export function FacultyCard({ f, index, readOnly }: { f: OrgFaculty; index: number; readOnly: boolean }) {
  const programs = f.departments.reduce((a, d) => a + d.programs.length, 0);
  return (
    <Card className={`border-t-4 ${ACCENTS[index % ACCENTS.length]}`}>
      <CardContent className="space-y-4 pt-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="h-5 w-5" /></span>
          <div className="min-w-0 flex-1">
            <EditableName name={f.name} readOnly={readOnly} className="text-lg font-bold" onRename={(v) => orgApi.rename('faculty', f.id, v)} onDelete={() => orgApi.remove('faculty', f.id)} />
            <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-muted-foreground"><span>{fa(f.departments.length)} گروه آموزشی</span><span className="inline-flex items-center gap-1"><GraduationCap className="h-3.5 w-3.5" />{fa(programs)} رشته</span></div>
          </div>
          <HeadChip kind="faculty" id={f.id} title={f.name} head={f.head} readOnly={readOnly} />
        </div>
        <div className="space-y-2">{f.departments.map((d) => <DepartmentBlock key={d.id} d={d} readOnly={readOnly} />)}</div>
        {!readOnly && <AddInline placeholder="نام گروه آموزشی جدید" onAdd={(n) => orgApi.addDepartment(f.id, n)} />}
      </CardContent>
    </Card>
  );
}
