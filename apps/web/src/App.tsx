import { Suspense } from 'react';
import { lazyRetry as lazy } from './lib/lazyRetry';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useMe } from './lib/auth';
import LoginPage from './pages/LoginPage';
import NotFoundPage from './pages/NotFoundPage';
import { OfflineBanner } from './components/OfflineBanner';
const ApplicantLayout = lazy(() => import('./pages/applicant/ApplicantLayout'));
const DashboardPage = lazy(() => import('./pages/applicant/DashboardPage'));
const ProfilePage = lazy(() => import('./pages/applicant/ProfilePage'));
const ResumePage = lazy(() => import('./pages/applicant/ResumePage'));
const CallsPage = lazy(() => import('./pages/applicant/CallsPage'));
const CallDetailPage = lazy(() => import('./pages/applicant/CallDetailPage'));
const ApplicationPage = lazy(() => import('./pages/applicant/ApplicationPage'));
import CommitteeLayout, { canManage } from './pages/committee/CommitteeLayout';
const AssignmentsPage = lazy(() => import('./pages/committee/AssignmentsPage'));
const DossierPage = lazy(() => import('./pages/committee/DossierPage'));
const QueuePage = lazy(() => import('./pages/committee/QueuePage'));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const CallsAdminPage = lazy(() => import('./pages/admin/CallsAdminPage'));
const CallEditorPage = lazy(() => import('./pages/admin/CallEditorPage'));
const ApplicationsAdminPage = lazy(() => import('./pages/admin/ApplicationsAdminPage'));
const MembersPage = lazy(() => import('./pages/admin/MembersPage'));
const RolesPage = lazy(() => import('./pages/admin/RolesPage'));
const OrgPage = lazy(() => import('./pages/admin/OrgPage'));
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'));
const TemplatesPage = lazy(() => import('./pages/admin/TemplatesPage'));
const ReviewLayout = lazy(() => import('./pages/review/ReviewLayout'));
const ReviewQueuePage = lazy(() => import('./pages/review/ReviewQueuePage'));
const AppealsPage = lazy(() => import('./pages/admin/AppealsPage'));
const TenantsPage = lazy(() => import('./pages/platform/TenantsPage'));
const PlatformUsersPage = lazy(() => import('./pages/platform/PlatformUsersPage'));
const PerformancePage = lazy(() => import('./pages/platform/PerformancePage'));
import { GraduationCap } from 'lucide-react';
import { Skeleton } from './components/ui';

function FullPageLoader() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4">
      <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-primary text-primary-foreground"><GraduationCap className="h-8 w-8" /></div>
      <Skeleton className="h-2 w-32" />
    </div>
  );
}

/** Sends each role to its home panel. */
function Home() {
  const { data: me } = useMe();
  if (!me) return <Navigate to="/login" replace />;
  if (me.roles.includes('super_admin') || me.roles.includes('university_admin')) return <Navigate to="/admin" replace />;
  if (me.roles.includes('committee_member') || me.roles.includes('committee_chair')) return <Navigate to="/committee" replace />;
  if (me.roles.some((r) => ['graduate_studies', 'selection_core', 'supervisor', 'academic_deputy', 'recruitment_board', 'faculty_dean', 'department_head'].includes(r))) return <Navigate to="/review" replace />;
  if (canManage(me.permissions)) return <Navigate to="/committee/queue" replace />;
  if (me.roles.includes('applicant')) return <Navigate to="/applicant" replace />;
  return <Navigate to="/login" replace />;
}

function RequireRole({ role, children }: { role: string | string[]; children: React.ReactNode }) {
  const { data: me, isLoading } = useMe();
  if (isLoading) return <FullPageLoader />;
  if (!me) return <Navigate to="/login" replace />;
  if (![role].flat().some((r) => me.roles.includes(r as never))) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  const { isLoading } = useMe();
  if (isLoading) return <FullPageLoader />;
  return (
    <ErrorBoundary>
    <OfflineBanner />
    <Suspense fallback={<FullPageLoader />}>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/applicant" element={<RequireRole role="applicant"><ApplicantLayout /></RequireRole>}>
        <Route index element={<DashboardPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="resume" element={<ResumePage />} />
        <Route path="calls" element={<CallsPage />} />
        <Route path="calls/:id" element={<CallDetailPage />} />
        <Route path="applications/:id" element={<ApplicationPage />} />
      </Route>
      <Route path="/committee" element={<RequireRole role={['committee_member', 'committee_chair', 'university_admin', 'super_admin']}><CommitteeLayout /></RequireRole>}>
        <Route index element={<AssignmentsPage />} />
        <Route path="queue" element={<QueuePage />} />
        <Route path="applications/:id" element={<DossierPage />} />
      </Route>
      <Route path="/admin" element={<RequireRole role={['university_admin', 'super_admin']}><AdminLayout /></RequireRole>}>
        <Route index element={<AdminDashboard />} />
        <Route path="calls" element={<CallsAdminPage />} />
        <Route path="calls/:id" element={<CallEditorPage />} />
        <Route path="applications" element={<ApplicationsAdminPage />} />
        <Route path="applications/:id" element={<DossierPage />} />
        <Route path="members" element={<MembersPage />} />
        <Route path="appeals" element={<AppealsPage />} />
        <Route path="committee" element={<QueuePage />} />
        <Route path="org" element={<OrgPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="reports" element={<ReportsPage />} />
      </Route>
      <Route path="/review" element={<RequireRole role={['graduate_studies', 'selection_core', 'supervisor', 'academic_deputy', 'recruitment_board', 'faculty_dean', 'department_head']}><ReviewLayout /></RequireRole>}>
        <Route index element={<ReviewQueuePage />} />
        <Route path="applications/:id" element={<DossierPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="structure" element={<OrgPage />} />
      </Route>
      <Route path="/platform" element={<RequireRole role="super_admin"><AdminLayout /></RequireRole>}>
        <Route index element={<TenantsPage />} />
        <Route path="users" element={<PlatformUsersPage />} />
        <Route path="performance" element={<PerformancePage />} />
      </Route>
      <Route path="/" element={<Home />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
    </ErrorBoundary>
  );
}
