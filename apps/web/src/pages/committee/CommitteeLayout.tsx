import { ClipboardList, Users } from 'lucide-react';
import { useMe } from '../../lib/auth';
import { AppShell } from '../../components/AppShell';

export const canManage = (perms: string[] = []) => perms.includes('evaluations.finalize') || perms.includes('members.manage');

export default function CommitteeLayout() {
  const { data: me } = useMe();
  const nav = [
    { to: '/committee', label: 'کارتابل ارزیابی', icon: ClipboardList, end: true },
    ...(canManage(me?.permissions) ? [{ to: '/committee/queue', label: 'مدیریت کمیته', icon: Users }] : []),
  ];
  const role = me?.roles.includes('committee_chair') ? 'رئیس کمیته' : me?.roles.includes('super_admin') ? 'مدیر ارشد سامانه' : me?.roles.includes('university_admin') ? 'مدیر دانشگاه' : 'عضو کمیته';
  return <AppShell nav={nav} title={me?.tenant?.name ?? 'کمیتهٔ جذب'} subtitle="کمیتهٔ جذب و گزینش" roleLabel={role} />;
}
