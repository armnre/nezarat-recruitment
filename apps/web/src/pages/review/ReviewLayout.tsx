import { BarChart3, ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useMe } from '../../lib/auth';

/** پنل نقش‌های مرحله‌ای: تحصیلات تکمیلی، هستهٔ گزینش و ناظر. */
export default function ReviewLayout() {
  const { data: me } = useMe();
  const roles = me?.roles ?? [];
  const perms = me?.permissions ?? [];
  const roleLabel = roles.includes('graduate_studies') ? 'تحصیلات تکمیلی' : roles.includes('selection_core') ? 'هستهٔ گزینش' : 'ناظر';
  const nav = [
    { to: '/review', label: 'کارتابل پرونده‌ها', icon: ClipboardCheck, end: true },
    ...(perms.includes('reports.export') || perms.includes('audit.view') ? [{ to: '/review/reports', label: 'گزارش‌ها و رویدادنگار', icon: BarChart3 }] : []),
  ];
  return <AppShell nav={nav} title={me?.tenant?.name ?? 'جذب اعضای هیئت علمی'} subtitle="بررسی و نظارت" roleLabel={roleLabel} />;
}
