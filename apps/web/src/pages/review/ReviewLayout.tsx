import { ClipboardCheck } from 'lucide-react';
import { AppShell } from '../../components/AppShell';
import { useMe } from '../../lib/auth';

/** پنل نقش‌های مرحله‌ای: تحصیلات تکمیلی، هستهٔ گزینش و ناظر. */
export default function ReviewLayout() {
  const { data: me } = useMe();
  const roles = me?.roles ?? [];
  const roleLabel = roles.includes('graduate_studies') ? 'تحصیلات تکمیلی' : roles.includes('selection_core') ? 'هستهٔ گزینش' : 'ناظر';
  return <AppShell nav={[{ to: '/review', label: 'کارتابل پرونده‌ها', icon: ClipboardCheck, end: true }]} title={me?.tenant?.name ?? 'جذب اعضای هیئت علمی'} subtitle="بررسی و نظارت" roleLabel={roleLabel} />;
}
