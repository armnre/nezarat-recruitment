import { Activity, Building, Users } from 'lucide-react';
import { AppShell } from '../../components/AppShell';

const nav = [
  { to: '/platform', label: 'دانشگاه‌ها و اشتراک', icon: Building, end: true },
  { to: '/platform/users', label: 'کاربران', icon: Users },
  { to: '/platform/performance', label: 'گزارش عملکرد', icon: Activity },
];

export default function PlatformLayout() {
  return <AppShell nav={nav} title="مدیریت پلتفرم" subtitle="سامانهٔ جامع جذب اساتید" roleLabel="مدیر پلتفرم" />;
}
