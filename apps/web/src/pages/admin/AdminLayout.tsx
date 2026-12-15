import { ShieldCheck, Activity, BarChart3, Building, Building2, ClipboardList, FileStack, LayoutDashboard, Scale, Megaphone, MessageSquareText, UserCog, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useMe } from '../../lib/auth';
import { api } from '../../lib/api';
import { AppShell, type NavItem } from '../../components/AppShell';

const universityNav: NavItem[] = [
  { to: '/admin', label: 'پیشخوان', icon: LayoutDashboard, end: true, section: 'مدیریت دانشگاه' },
  { to: '/admin/calls', label: 'فراخوان‌ها', icon: Megaphone },
  { to: '/admin/applications', label: 'پرونده‌ها', icon: FileStack },
  { to: '/admin/committee', label: 'مدیریت داوری', icon: ClipboardList },
  { to: '/admin/appeals', label: 'اعتراض‌ها', icon: Scale },
  { to: '/admin/members', label: 'اعضای کمیته', icon: Users },
  { to: '/admin/org', label: 'ساختار دانشگاه و رشته‌ها', icon: Building2 },
  { to: '/admin/roles', label: 'نقش‌ها و دسترسی‌ها', icon: ShieldCheck },
  { to: '/admin/templates', label: 'قالب پیام‌ها', icon: MessageSquareText },
  { to: '/admin/reports', label: 'گزارش و رویدادها', icon: BarChart3 },
];
const platformNav: NavItem[] = [
  { to: '/platform', label: 'دانشگاه‌ها و زیردامنه‌ها', icon: Building, end: true, section: 'مدیریت سامانه' },
  { to: '/platform/users', label: 'کاربران سامانه', icon: UserCog },
  { to: '/platform/performance', label: 'گزارش عملکرد', icon: Activity },
];

/** پنل یکپارچهٔ مدیریت: مدیر دانشگاه بخش دانشگاه را می‌بیند و مدیر ارشد، هم دانشگاه و هم سامانه را. */
export default function AdminLayout() {
  const { data: me } = useMe();
  const isSuper = !!me?.roles.includes('super_admin');
  const tenants = useQuery({ queryKey: ['platform-tenants'], queryFn: () => api<{ id: string; name: string }[]>('/platform/tenants'), enabled: isSuper });
  const switcher = isSuper && (tenants.data?.length ?? 0) > 1 ? (
    <label className="block px-5 pb-3">
      <span className="mb-1.5 block text-[11px] text-sidebar-foreground/60">دانشگاه در حال مدیریت</span>
      <select className="h-9 w-full rounded-lg border border-white/10 bg-white/5 px-2 text-sm text-white outline-none focus:border-accent"
        value={me?.tenant?.id ?? ''} onChange={(e) => { localStorage.setItem('actingTenantId', e.target.value); window.location.assign('/admin'); }}>
        {tenants.data!.map((t) => <option key={t.id} value={t.id} className="text-foreground">{t.name}</option>)}
      </select>
    </label>
  ) : null;
  return (
    <AppShell nav={isSuper ? [...universityNav, ...platformNav] : universityNav} title={me?.tenant?.name ?? 'پنل مدیریت'}
      subtitle={isSuper ? 'پنل مدیر ارشد سامانه' : 'پنل مدیریت جذب'} roleLabel={isSuper ? 'مدیر ارشد سامانه' : 'مدیر دانشگاه'} headerExtra={switcher} />
  );
}
