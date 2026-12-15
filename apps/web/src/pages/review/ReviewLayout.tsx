import { BarChart3, Building2, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useMe } from '../../lib/auth';

/** پنل نقش‌های مرحله‌ای و سازمانی: تحصیلات تکمیلی، هستهٔ گزینش، ناظر، معاون آموزشی، هیئت اجرایی جذب، رئیس دانشکده و مدیر گروه. */
export default function ReviewLayout() {
  const { data: me } = useMe();
  const roles = me?.roles ?? [];
  const perms = me?.permissions ?? [];
  const LABELS: [string, string][] = [['academic_deputy', 'معاون آموزشی و تحصیلات تکمیلی'], ['recruitment_board', 'هیئت اجرایی جذب'], ['faculty_dean', 'رئیس دانشکده'], ['department_head', 'مدیر گروه آموزشی'], ['graduate_studies', 'تحصیلات تکمیلی'], ['selection_core', 'هستهٔ گزینش']];
  const roleLabel = LABELS.find(([k]) => roles.includes(k as never))?.[1] ?? 'ناظر';
  const nav = [
    { to: '/review', label: 'کارتابل پرونده‌ها', icon: ClipboardCheck, end: true },
    { to: '/review/structure', label: 'دانشکده‌ها و رشته‌ها', icon: Building2 },
    ...(perms.includes('reports.export') || perms.includes('audit.view') ? [{ to: '/review/reports', label: 'گزارش‌ها و رویدادنگار', icon: BarChart3 }] : []),
  ];
  return <AppShell nav={nav} title={me?.tenant?.name ?? 'جذب اعضای هیئت علمی'} subtitle="بررسی و نظارت" roleLabel={roleLabel} />;
}
