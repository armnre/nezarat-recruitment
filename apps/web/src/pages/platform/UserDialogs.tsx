import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toLatinDigits } from '@nezarat/shared';
import { api, ApiError } from '../../lib/api';
import { Alert, Button, Field, Input, Select } from '../../components/ui';
import { Dialog } from '../../components/dialog';
import { toast } from '../../components/toast';
import type { PlatformUser, TenantRow } from './types';

export const TENANT_ROLES = [
  { key: 'applicant', label: 'متقاضی', hint: 'ثبت پرونده و ارسال درخواست' },
  { key: 'committee_member', label: 'عضو کمیته', hint: 'داوری پرونده‌های تخصیص‌یافته' },
  { key: 'committee_chair', label: 'رئیس کمیته', hint: 'داوری، تغییر وضعیت و تصمیم نهایی' },
  { key: 'university_admin', label: 'مدیر دانشگاه', hint: 'دسترسی کامل به پنل دانشگاه' },
  { key: 'graduate_studies', label: 'تحصیلات تکمیلی', hint: 'بررسی سوابق تحصیلی و تأیید مرحلهٔ تحصیلات تکمیلی' },
  { key: 'selection_core', label: 'هستهٔ گزینش', hint: 'بررسی صلاحیت عمومی و تأیید نهایی گزینش' },
  { key: 'supervisor', label: 'ناظر', hint: 'مشاهدهٔ همهٔ پرونده‌ها و گزارش‌ها بدون امکان تغییر' },
  { key: 'academic_deputy', label: 'معاون آموزشی و تحصیلات تکمیلی', hint: 'مشاهدهٔ همهٔ پرونده‌ها، تأیید مرحلهٔ تحصیلات تکمیلی و گزارش‌ها' },
  { key: 'recruitment_board', label: 'هیئت اجرایی جذب', hint: 'مشاهدهٔ همهٔ پرونده‌ها، تأیید مرحلهٔ گزینش و گزارش‌ها' },
] as const;

function RolePicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {TENANT_ROLES.map((r) => {
        const on = value.includes(r.key);
        return (
          <label key={r.key} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors ${on ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}`}>
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[hsl(var(--primary))]" checked={on}
              onChange={(e) => onChange(e.target.checked ? [...value, r.key] : value.filter((k) => k !== r.key))} />
            <span><span className="block text-sm font-medium">{r.label}</span><span className="block text-xs text-muted-foreground">{r.hint}</span></span>
          </label>
        );
      })}
    </div>
  );
}

const errMsg = (e: unknown) => (e instanceof ApiError ? e.message : 'خطا در ذخیره');

export function RolesDialog({ user, onClose }: { user: PlatformUser; onClose: () => void }) {
  const qc = useQueryClient();
  const [roles, setRoles] = useState<string[]>(user.roles.filter((r) => TENANT_ROLES.some((t) => t.key === r)));
  const save = useMutation({
    mutationFn: () => api(`/platform/users/${user.id}/roles`, { method: 'PUT', body: { roles } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['platform-users'] }); toast.success('نقش‌های کاربر به‌روزرسانی شد'); onClose(); },
  });
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()} title="مدیریت نقش‌ها" description={`${user.fullName || user.email || user.mobile} · ${user.tenantName ?? ''}`}>
      <div className="space-y-4">
        {save.error && <Alert tone="error">{errMsg(save.error)}</Alert>}
        <RolePicker value={roles} onChange={setRoles} />
        {!roles.length && <Alert tone="warning">بدون نقش، کاربر به هیچ پنلی دسترسی نخواهد داشت.</Alert>}
        <p className="text-xs text-muted-foreground">پس از ذخیره، کاربر باید دوباره وارد سامانه شود.</p>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose}>انصراف</Button>
          <Button loading={save.isPending} onClick={() => save.mutate()}>ذخیرهٔ نقش‌ها</Button>
        </div>
      </div>
    </Dialog>
  );
}

export function CreateUserDialog({ tenants, onClose }: { tenants: TenantRow[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState({ tenantId: tenants[0]?.id ?? '', fullName: '', mobile: '', email: '', password: '' });
  const [roles, setRoles] = useState<string[]>(['committee_member']);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: k === 'mobile' ? toLatinDigits(e.target.value).replace(/\D/g, '') : e.target.value });
  const save = useMutation({
    mutationFn: () => api('/platform/users', { method: 'POST', body: { ...f, mobile: f.mobile || null, email: f.email.trim() || null, password: f.password || null, roles } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['platform-users'] }); toast.success('کاربر جدید ساخته شد'); onClose(); },
  });
  return (
    <Dialog open wide onOpenChange={(v) => !v && onClose()} title="کاربر جدید" description="متقاضیان و اعضای کمیته با موبایل، و مدیران با ایمیل و رمز وارد می‌شوند.">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        {save.error && <Alert tone="error">{errMsg(save.error)}</Alert>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="دانشگاه *"><Select value={f.tenantId} onChange={set('tenantId')} required>{tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></Field>
          <Field label="نام و نام خانوادگی *"><Input value={f.fullName} onChange={set('fullName')} required /></Field>
          <Field label="موبایل" hint="برای ورود پیامکی"><Input dir="ltr" inputMode="tel" maxLength={11} placeholder="09xxxxxxxxx" value={f.mobile} onChange={set('mobile')} /></Field>
          <Field label="ایمیل" hint="برای ورود با رمز"><Input dir="ltr" type="email" value={f.email} onChange={set('email')} /></Field>
          <Field label="رمز عبور" hint="اختیاری؛ حداقل ۱۲ کاراکتر"><Input dir="ltr" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        </div>
        <div><div className="mb-2 text-sm font-medium">نقش‌ها</div><RolePicker value={roles} onChange={setRoles} /></div>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>انصراف</Button>
          <Button loading={save.isPending} disabled={!roles.length}>ساخت کاربر</Button>
        </div>
      </form>
    </Dialog>
  );
}
