import { BookOpen, LayoutDashboard, Megaphone, UserRound } from 'lucide-react';
import { useMe } from '../../lib/auth';
import { AppShell } from '../../components/AppShell';
export { PageTitle } from '../../components/ui';

const nav = [
  { to: '/applicant', label: 'پیشخوان', icon: LayoutDashboard, end: true },
  { to: '/applicant/profile', label: 'پروندهٔ شخصی', icon: UserRound },
  { to: '/applicant/resume', label: 'رزومهٔ علمی', icon: BookOpen },
  { to: '/applicant/calls', label: 'فراخوان‌ها', icon: Megaphone },
];

const tabs = [
  { to: '/applicant', label: 'خانه', icon: LayoutDashboard, end: true },
  { to: '/applicant/calls', label: 'فراخوان‌ها', icon: Megaphone },
  { to: '/applicant/resume', label: 'رزومه', icon: BookOpen },
  { to: '/applicant/profile', label: 'پرونده', icon: UserRound },
];

export default function ApplicantLayout() {
  const { data: me } = useMe();
  return <AppShell nav={nav} title={me?.tenant?.name ?? 'سامانهٔ جذب'} subtitle="سامانهٔ جذب هیئت علمی" roleLabel="متقاضی" mobileTabs={tabs} />;
}
