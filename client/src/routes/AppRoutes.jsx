import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { ProtectedRoute } from '../components/layout/ProtectedRoute';
import { AcceptInvitePage } from '../pages/auth/AcceptInvitePage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { WorkspaceOnboardingPage } from '../pages/auth/WorkspaceOnboardingPage';
import { AnalyticsPage } from '../pages/analytics/AnalyticsPage';
import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { IncidentDetailPage } from '../pages/incidents/IncidentDetailPage';
import { IncidentsPage } from '../pages/incidents/IncidentsPage';
import { NotificationsPage } from '../pages/notifications/NotificationsPage';
import { ProfileSettingsPage } from '../pages/settings/ProfileSettingsPage';
import { WorkspaceSettingsPage } from '../pages/settings/WorkspaceSettingsPage';
import { TeamPage } from '../pages/team/TeamPage';

export const AppRoutes = () => (
  <Routes>
    <Route path="/login" element={<LoginPage />} />
    <Route path="/register" element={<RegisterPage />} />
    <Route path="/accept-invite" element={<AcceptInvitePage />} />

    <Route element={<ProtectedRoute requireWorkspace={false} />}>
      <Route path="/onboarding" element={<WorkspaceOnboardingPage />} />
    </Route>

    <Route element={<ProtectedRoute requireWorkspace={true} />}>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/incidents" element={<IncidentsPage />} />
        <Route path="/incidents/:id" element={<IncidentDetailPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/settings/workspace" element={<WorkspaceSettingsPage />} />
        <Route path="/settings/profile" element={<ProfileSettingsPage />} />
      </Route>
    </Route>

    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);
