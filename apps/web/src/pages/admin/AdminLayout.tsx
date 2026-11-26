import { BarChart3, Building2, ClipboardList, FileStack, LayoutDashboard, Megaphone, MessageSquareText, Users } from 'lucide-react';
import { useMe } from '../../lib/auth';
import { AppShell } from '../../components/AppShell';

const nav = [
  { to: '/admin', label: 'پیشخوان', icon: LayoutDashboard, end: true },
  { to: '/admin/calls', label: 'فراخوان‌ها', icon: Megaphone },
  { to: '/admin/applications', label: 'پرونده‌ها', icon: FileStack },
  { to: '/admin/members', label: 'اعضای کمیته', icon: Users },
  { to: '/admin/committee', label: 'مدیریت داوری', icon: ClipboardList },
  { to: '/admin/org', label: 'ساختار سازمانی', icon: Building2 },
  { to: '/admin/templates', label: 'قالب پیام‌ها', icon: MessageSquareText },
  { to: '/admin/reports', label: 'گزارش و رویدادها', icon: BarChart3 },
];

export default function AdminLayout() {
  const { data: me } = useMe();
  return <AppShell nav={nav} title={me?.tenant?.name ?? 'مدیریت'} subtitle="پنل مدیریت جذب" roleLabel="مدیر دانشگاه" />;
}
