import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Pencil, Plus, Trash2 } from 'lucide-react';
import { RESUME_LABELS, resumeSchemas, type ResumeSection } from '@nezarat/shared';
import { api, ApiError } from '../../lib/api';
import { cn, fa, faMoney, jDate } from '../../lib/format';
import { UNIVERSITIES } from '../../lib/iran';
import type { ResumeItem } from '../../lib/types';
import { Alert, Button, Field, Input, Select, Textarea } from '../../components/ui';
import { ConfirmDialog, Dialog } from '../../components/dialog';
import { toast } from '../../components/toast';
import { JalaliDateInput } from '../../components/JalaliDateInput';
import { OptionCards } from '../../components/OptionCards';
import { SearchPicker } from '../../components/SearchPicker';
import { optionLabel, RESUME_FIELDS, type FieldDef } from './resumeFields';
import { SECTION_HINTS, SECTION_ICONS } from './resumeIcons';

const DEGREE_TONE: Record<string, string> = { bachelor: 'bg-info/10 text-info', master: 'bg-primary/10 text-primary', phd: 'bg-accent/20 text-accent-foreground', postdoc: 'bg-success/10 text-success' };
const show = (f: FieldDef, v: unknown) => f.type === 'date' ? jDate(v as string) : f.name === 'budget' ? `${faMoney(v as number)} ریال` : fa(optionLabel(f, v));

export function ResumeSectionEditor({ section, items }: { section: ResumeSection; items: ResumeItem[] }) {
  const [editing, setEditing] = useState<ResumeItem | 'new' | null>(null);
  const [deleting, setDeleting] = useState<ResumeItem | null>(null);
  const qc = useQueryClient();
  const del = useMutation({
    mutationFn: (id: string) => api(`/resume/${section}/${id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile'] }); setDeleting(null); toast.info('مورد حذف شد'); },
    onError: (e) => { setDeleting(null); toast.error(e instanceof ApiError ? e.message : 'خطا در حذف'); },
  });
  const fields = RESUME_FIELDS[section];
  const Icon = SECTION_ICONS[section];

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <button type="button" onClick={() => setEditing('new')}
          className="flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-muted/20 px-6 py-10 text-center transition-colors hover:border-primary/40 hover:bg-secondary/30">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-primary"><Icon className="h-7 w-7" /></span>
          <span><span className="block font-medium">هنوز موردی در «{RESUME_LABELS[section]}» ثبت نشده</span><span className="mt-1 block text-sm text-muted-foreground">{SECTION_HINTS[section]}</span></span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"><Plus className="h-4 w-4" />افزودن اولین مورد</span>
        </button>
      ) : (
        <>
          <ul className={cn('space-y-3', section === 'education' && 'relative before:absolute before:bottom-6 before:right-[23px] before:top-6 before:w-0.5 before:bg-border')}>
            {items.map((it) => <ItemRow key={it.id} section={section} item={it} fields={fields} onEdit={() => setEditing(it)} onDelete={() => setDeleting(it)} />)}
          </ul>
          <Button variant="outline" className="w-full rounded-xl border-dashed sm:w-auto" onClick={() => setEditing('new')}><Plus className="h-4 w-4" />افزودن مورد جدید</Button>
        </>
      )}
      {editing && <ItemDialog section={section} item={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      <ConfirmDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)} title="حذف مورد" description="این مورد از رزومهٔ شما حذف می‌شود. ادامه می‌دهید؟"
        confirmText="حذف" loading={del.isPending} onConfirm={() => deleting && del.mutate(deleting.id)} />
    </div>
  );
}

function ItemRow({ section, item, fields, onEdit, onDelete }: { section: ResumeSection; item: ResumeItem; fields: FieldDef[]; onEdit: () => void; onDelete: () => void }) {
  const Icon = SECTION_ICONS[section];
  const isSel = fields[0].type === 'select';
  const title = isSel ? String(item[fields[1].name] ?? '') : String(item[fields[0].name] ?? '');
  const badge = isSel ? optionLabel(fields[0], item[fields[0].name]) : null;
  const meta = fields.slice(isSel ? 2 : 1).filter((f) => item[f.name] != null && item[f.name] !== '' && f.type !== 'textarea').slice(0, 4);
  const note = fields.find((f) => f.type === 'textarea' && f !== fields[0] && item[f.name]);
  return (
    <li className="group relative flex items-start gap-3 rounded-2xl border bg-card p-3.5 shadow-sm transition-all hover:border-primary/30 hover:shadow-card sm:p-4">
      <span className={cn('relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-4 ring-card', section === 'education' ? DEGREE_TONE[String(item.degree)] ?? 'bg-muted' : 'bg-secondary text-primary')}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {badge && <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">{badge}</span>}
          <p className="line-clamp-2 font-semibold leading-7">{title || '—'}</p>
        </div>
        {meta.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {meta.map((f) => <span key={f.name} className="inline-flex items-center gap-1">{f.name === 'university' && <Building2 className="h-3 w-3" />}<span className="text-muted-foreground/70">{f.label}:</span> {show(f, item[f.name])}</span>)}
          </div>
        )}
        {note && <p className="mt-2 line-clamp-2 rounded-lg bg-muted/40 px-2.5 py-1.5 text-xs leading-6 text-muted-foreground">{String(item[note.name])}</p>}
      </div>
      <div className="flex shrink-0 flex-col gap-1 sm:flex-row sm:opacity-60 sm:transition-opacity sm:group-hover:opacity-100">
        <Button variant="ghost" size="icon" aria-label="ویرایش" onClick={onEdit}><Pencil className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" aria-label="حذف" onClick={onDelete}><Trash2 className="h-4 w-4 text-destructive" /></Button>
      </div>
    </li>
  );
}

function ItemDialog({ section, item, onClose }: { section: ResumeSection; item: ResumeItem | null; onClose: () => void }) {
  const qc = useQueryClient();
  const fields = RESUME_FIELDS[section];
  const [error, setError] = useState('');
  const form = useForm<Record<string, unknown>>({
    resolver: zodResolver(resumeSchemas[section] as never),
    defaultValues: Object.fromEntries(fields.map((f) => [f.name, item?.[f.name] ?? (f.type === 'date' ? null : '')])),
  });
  const save = useMutation({
    mutationFn: (data: Record<string, unknown>) => item
      ? api(`/resume/${section}/${item.id}`, { method: 'PUT', body: data })
      : api(`/resume/${section}`, { method: 'POST', body: data }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['profile'] }); toast.success(item ? 'تغییرات ذخیره شد' : 'مورد جدید افزوده شد'); onClose(); },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'خطا در ذخیره'),
  });
  const errs = form.formState.errors;
  const onSubmit = form.handleSubmit(() => save.mutate(form.getValues()));
  const wideField = (f: FieldDef) => f.type === 'textarea' || (f.type === 'select' && (f.options?.length ?? 0) <= 4);

  return (
    <Dialog wide open onOpenChange={(v) => !v && onClose()} title={`${item ? 'ویرایش' : 'افزودن'} ${RESUME_LABELS[section]}`} description={SECTION_HINTS[section]}>
      <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={onSubmit}>
        {error && <div className="sm:col-span-2"><Alert tone="error">{error}</Alert></div>}
        {fields.map((f) => (
          <div key={f.name} className={wideField(f) ? 'sm:col-span-2' : ''}><Field label={f.label + (f.required ? ' *' : '')} error={errs[f.name]?.message as string | undefined}>
            {f.type === 'date' ? (
              <Controller control={form.control} name={f.name} render={({ field }) => <JalaliDateInput value={field.value as string | null} onChange={field.onChange} invalid={!!errs[f.name]} />} />
            ) : f.type === 'select' && f.options!.length <= 4 ? (
              <Controller control={form.control} name={f.name} render={({ field }) => (
                <OptionCards cols={f.options!.length > 2 ? 4 : 2} value={field.value as string} onChange={field.onChange} invalid={!!errs[f.name]} options={f.options!.map(([value, label]) => ({ value, label }))} />
              )} />
            ) : f.type === 'select' ? (
              <Select className="h-11 rounded-xl" {...form.register(f.name)} aria-invalid={!!errs[f.name]}>
                <option value="">انتخاب کنید</option>
                {f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            ) : f.name === 'university' ? (
              <Controller control={form.control} name={f.name} render={({ field }) => (
                <SearchPicker icon={Building2} title="انتخاب دانشگاه" placeholder="جستجو یا ورود نام دانشگاه" options={UNIVERSITIES} value={field.value as string} onChange={field.onChange} invalid={!!errs[f.name]} />
              )} />
            ) : f.type === 'textarea' ? (
              <Textarea className="rounded-xl" {...form.register(f.name)} aria-invalid={!!errs[f.name]} />
            ) : (
              <Input className="h-11 rounded-xl" {...form.register(f.name)} dir={f.ltr || f.type === 'number' ? 'ltr' : undefined} inputMode={f.type === 'number' ? 'decimal' : undefined} aria-invalid={!!errs[f.name]} />
            )}
          </Field></div>
        ))}
        <div className="flex flex-col-reverse gap-2 border-t pt-4 sm:col-span-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" className="rounded-xl" onClick={onClose}>انصراف</Button>
          <Button className="rounded-xl" loading={save.isPending}>{item ? 'ذخیرهٔ تغییرات' : 'افزودن'}</Button>
        </div>
      </form>
    </Dialog>
  );
}
