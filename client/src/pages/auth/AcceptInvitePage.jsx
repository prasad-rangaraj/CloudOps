import { useEffect } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { workspaceService } from '../../services/workspaceService';
import { RoleBadge } from '../../components/common/Badge';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const AcceptInvitePage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const { isAuthenticated, user } = useAuth();
  const { selectWorkspace, refreshWorkspaces } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const {
    data: invitation,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['invitation-preview', token],
    queryFn: () => workspaceService.previewInvitation(token),
    enabled: Boolean(token),
    retry: false,
  });

  const acceptMutation = useMutation({
    mutationFn: () => workspaceService.acceptInvitation(token),
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await refreshWorkspaces();
      selectWorkspace(data.workspace._id);
      toast.success(`Joined ${data.workspace.name}!`);
      navigate('/dashboard', { replace: true });
    },
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    if (!token) {
      navigate('/onboarding', { replace: true });
    }
  }, [token, navigate]);

  return (
    <div className="min-h-screen cloud-page flex items-center justify-center px-4 py-12 relative">
      <div className="absolute top-5 right-5">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md cloud-card p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-6">
          <img src="/cloudops-logo.png" alt="CloudOps" className="h-10 w-auto object-contain shrink-0" />
          <div>
            <h1 className="text-lg font-bold cloud-text">Workspace Invitation</h1>
            <p className="text-xs cloud-text-muted">CloudOps Multi-User Collaboration</p>
          </div>
        </div>

        {isLoading ? (
          <div className="py-8 text-center text-sm cloud-text-muted">Validating invitation...</div>
        ) : error ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-[#EE3170]">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Invalid or expired invitation</p>
                <p className="mt-1">{error.message}</p>
              </div>
            </div>
            <Link to="/login" className="cloud-btn-secondary w-full">
              Go to Login
            </Link>
          </div>
        ) : invitation ? (
          <div className="space-y-5">
            <div className="rounded-xl border cloud-border cloud-surface p-4 space-y-2">
              <p className="text-xs cloud-text-muted">You have been invited to join</p>
              <h2 className="text-lg font-semibold cloud-text">{invitation.workspaceId?.name}</h2>
              {invitation.workspaceId?.description && (
                <p className="text-xs cloud-text-muted">{invitation.workspaceId.description}</p>
              )}
              <div className="pt-2 flex items-center justify-between text-xs">
                <span className="cloud-text-muted">Invited email:</span>
                <span className="font-medium cloud-text">{invitation.email}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="cloud-text-muted">Assigned role:</span>
                <RoleBadge role={invitation.role} />
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="cloud-text-muted">Invited by:</span>
                <span className="cloud-text">{invitation.invitedBy?.name}</span>
              </div>
            </div>

            {isAuthenticated ? (
              <div className="space-y-3">
                <p className="text-xs cloud-text-muted">
                  Signed in as <strong className="cloud-text">{user?.email}</strong>
                </p>
                <button
                  type="button"
                  onClick={() => acceptMutation.mutate()}
                  disabled={acceptMutation.isPending}
                  className="cloud-btn-primary w-full"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {acceptMutation.isPending ? 'Joining Workspace...' : 'Accept & Join Workspace'}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs cloud-text-muted">
                  Sign in or register with <strong>{invitation.email}</strong> to accept this invite.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <Link
                    to="/login"
                    state={{ from: location }}
                    className="cloud-btn-primary text-center"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    state={{ from: location }}
                    className="cloud-btn-secondary text-center"
                  >
                    Register
                  </Link>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
