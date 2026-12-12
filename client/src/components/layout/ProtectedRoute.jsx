import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export const ProtectedRoute = ({ requireWorkspace = true }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { workspaces, isLoading: workspaceLoading } = useWorkspace();
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0E0F12]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0A66FF] border-t-transparent" />
          <p className="text-xs text-zinc-400">Authenticating session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireWorkspace && workspaceLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0E0F12]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#0A66FF] border-t-transparent" />
      </div>
    );
  }

  if (requireWorkspace && !workspaceLoading && workspaces.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  return <Outlet />;
};
