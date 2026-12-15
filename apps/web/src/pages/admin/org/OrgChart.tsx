import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase, Building2, ChevronDown, Crown, Landmark, Network, Plus, Users } from 'lucide-react';
import { ORG_UNIT_KINDS } from '@nezarat/shared';
import { api } from '../../../lib/api';
import type { OrgUnit } from '../../../lib/types';
import { Button, Card, CardContent, EmptyState, Input, Select, Skeleton } from '../../../components/ui';
import { toast } from '../../../components/toast';
import { EditableName, errMsg } from './shared';

const ICON: Record<string, typeof Network> = { presidency: Crown, deputy: Landmark, faculty: Building2, department: Users, office: Briefcase, unit: Network };
const TONE: Record<string, string> = { presidency: 'bg-primary text-primary-foreground', deputy: 'bg-accent/20 text-accent-foreground', faculty: 'bg-primary/10 text-primary', department: 'bg-success/10 text-success', office: 'bg-muted text-muted-foreground', unit: 'bg-muted text-muted-foreground' };

function AddChild({ parentId, onDone }: { parentId: string | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(''); const [kind, setKind] = useState('office');
  const m = useMutation({
    mutationFn: () => api('/admin/org-units', { method: 'POST', body: { name, parentId, kind } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['org-chart'] }); toast.success('واحد افزوده شد'); onDone(); },
    onError: (e) => toast.error(errMsg(e)),
  });
  return (
    <form className="my-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) m.mutate(); }}>
      <Input className="h-8 w-56" placeholder="نام واحد" value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      <Select className="h-8 w-40" value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(ORG_UNIT_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
      <Button size="sm" type="submit" loading={m.isPending}>افزودن</Button>
      <Button size="sm" type="button" variant="ghost" onClick={onDone}>انصراف</Button>
    </form>
  );
}

function Node({ u, kids, readOnly, depth }: { u: OrgUnit; kids: Map<string | null, OrgUnit[]>; readOnly: boolean; depth: number }) {
  const children = kids.get(u.id) ?? [];
  const [open, setOpen] = useState(depth < 2); const [adding, setAdding] = useState(false);
  const Icon = ICON[u.kind] ?? Network;
  return (
    <li className="relative">
      <div className="flex items-center gap-2 py-1">
        {children.length ? <button onClick={() => setOpen(!open)} aria-label="باز/بستن" className="rounded p-0.5 hover:bg-muted"><ChevronDown className={`h-4 w-4 transition ${open ? '' : 'rotate-90'}`} /></button> : <span className="w-5" />}
        <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${TONE[u.kind] ?? TONE.unit}`}><Icon className="h-3.5 w-3.5" /></span>
        <EditableName name={u.name} readOnly={readOnly || u.kind === 'department'} className={u.kind === 'presidency' || u.kind === 'deputy' || u.kind === 'faculty' ? 'font-semibold' : 'text-sm'}
          onRename={(v) => api(`/admin/org-units/${u.id}`, { method: 'PUT', body: { name: v, kind: u.kind } })} onDelete={() => api(`/admin/org-units/${u.id}`, { method: 'DELETE' })} />
        {!!children.length && <span className="text-xs text-muted-foreground">({children.length.toLocaleString('fa-IR')})</span>}
        {!readOnly && <button onClick={() => { setAdding(true); setOpen(true); }} aria-label="افزودن زیرمجموعه" className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-primary"><Plus className="h-3.5 w-3.5" /></button>}
      </div>
      {adding && <div className="ps-12"><AddChild parentId={u.id} onDone={() => setAdding(false)} /></div>}
      {open && !!children.length && (
        <ul className="ms-3 border-s-2 border-dashed border-border ps-4">
          {children.map((c) => <Node key={c.id} u={c} kids={kids} readOnly={readOnly} depth={depth + 1} />)}
        </ul>
      )}
    </li>
  );
}

export function OrgChart({ readOnly }: { readOnly: boolean }) {
  const { data, isLoading } = useQuery({ queryKey: ['org-chart'], queryFn: () => api<OrgUnit[]>('/org/chart') });
  const [adding, setAdding] = useState(false);
  const kids = useMemo(() => {
    const m = new Map<string | null, OrgUnit[]>();
    for (const u of data ?? []) m.set(u.parentId, [...(m.get(u.parentId) ?? []), u]);
    return m;
  }, [data]);
  if (isLoading) return <Skeleton className="h-96" />;
  const roots = kids.get(null) ?? [];
  return (
    <Card>
      <CardContent className="overflow-x-auto pt-5">
        {!roots.length ? <EmptyState icon={Network} title="نمودار سازمانی هنوز تعریف نشده است" description="واحد ریشه (مثلاً ریاست دانشگاه) را اضافه کنید." /> : (
          <ul className="min-w-[560px]">{roots.map((r) => <Node key={r.id} u={r} kids={kids} readOnly={readOnly} depth={0} />)}</ul>
        )}
        {!readOnly && (adding ? <AddChild parentId={null} onDone={() => setAdding(false)} /> : <Button className="mt-3" size="sm" variant="outline" onClick={() => setAdding(true)}><Plus className="h-4 w-4" />واحد ریشه</Button>)}
      </CardContent>
    </Card>
  );
}
