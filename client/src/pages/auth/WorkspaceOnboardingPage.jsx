import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Building2, CheckCircle2, KeyRound, LogOut, Mail } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { workspaceService } from '../../services/workspaceService';
import { RoleBadge } from '../../components/common/Badge';
import { ThemeToggle } from '../../components/common/ThemeToggle';

export const WorkspaceOnboardingPage = () => {
  const { user, logout } = useAuth();
  const { workspaces, selectWorkspace, refreshWorkspaces } = useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [wsName, setWsName] = useState('');
  const [wsDescription, setWsDescription] = useState('');
  const [inviteInput, setInviteInput] = useState('');

  const { data: myInvitations = [] } = useQuery({
    queryKey: ['my-invitations'],
    queryFn: workspaceService.listMyInvitations,
  });

  const acceptByIdMutation = useMutation({
    mutationFn: workspaceService.acceptInvitationById,
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await queryClient.invalidateQueries({ queryKey: ['my-invitations'] });
      await refreshWorkspaces();
      selectWorkspace(data.workspace._id);
      toast.success(`Joined "${data.workspace.name}" as ${data.membership.role}`);
      navigate('/dashboard');
    },
    onError: (err) => toast.error(err.message),
  });

  const createMutation = useMutation({
    mutationFn: workspaceService.createWorkspace,
    onSuccess: async (workspace) => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await refreshWorkspaces();
      selectWorkspace(workspace._id);
      toast.success(`Workspace "${workspace.name}" created!`);
      navigate('/dashboard');
    },
    onError: (err) => toast.error(err.message),
  });

  const acceptMutation = useMutation({
    mutationFn: workspaceService.acceptInvitation,
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await refreshWorkspaces();
      selectWorkspace(data.workspace._id);
      toast.success(`Joined "${data.workspace.name}" as ${data.membership.role}`);
      navigate('/dashboard');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCreate = (e) => {
    e.preventDefault();
    if (wsName.trim().length < 2) {
      toast.error('Workspace name must be at least 2 characters');
      return;
    }
    createMutation.mutate({ name: wsName.trim(), description: wsDescription.trim() });
  };

  const extractToken = (raw) => {
    const trimmed = raw.trim();
    if (!trimmed) return '';
    try {
      if (trimmed.includes('token=')) {
        const url = new URL(trimmed.startsWith('http') ? trimmed : `http://localhost${trimmed}`);
        return url.searchParams.get('token') || trimmed;
      }
    } catch {
      // fall back to raw token
    }
    return trimmed;
  };

  const handleAcceptInvite = (e) => {
    e.preventDefault();
    const token = extractToken(inviteInput);
    if (token.length < 16) {
      toast.error('Please enter a valid invitation link or token');
      return;
    }
    acceptMutation.mutate(token);
  };

  return (
    <div className="min-h-screen cloud-page px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <img src="/cloudops-logo.png" alt="CloudOps" className="h-10 w-auto object-contain shrink-0" />
            <div>
              <h1 className="text-xl font-bold cloud-text">Welcome, {user?.name}</h1>
              <p className="text-xs cloud-text-muted">{user?.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {workspaces.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="cloud-btn-secondary text-xs"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              className="cloud-btn-secondary text-xs text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {myInvitations.length > 0 && (
          <div className="cloud-card p-6 mb-6 space-y-3">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#0A66FF]" />
              <h2 className="text-base font-semibold cloud-text">
                Pending Invitations for You ({myInvitations.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myInvitations.map((inv) => (
                <div
                  key={inv._id}
                  className="flex items-center justify-between gap-3 rounded-2xl cloud-surface p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-semibold cloud-text">
                        {inv.workspaceId?.name}
                      </p>
                      <RoleBadge role={inv.role} />
                    </div>
                    <p className="text-[11px] cloud-text-muted mt-0.5">
                      Invited by {inv.invitedBy?.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={acceptByIdMutation.isPending}
                    onClick={() => acceptByIdMutation.mutate(inv._id)}
                    className="cloud-btn-primary text-xs px-3.5 py-1.5 shrink-0"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Accept &amp; Join
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="cloud-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0A66FF]/15 text-[#0A66FF]">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold cloud-text">Create New Workspace</h2>
                <p className="text-xs cloud-text-muted">Start an isolated organization as Owner</p>
              </div>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Workspace Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g., Platform SRE Team"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="cloud-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Description <span className="cloud-text-subtle">(optional)</span>
                </label>
                <textarea
                  rows={3}
                  placeholder="Production services, APIs, and infrastructure alerts..."
                  value={wsDescription}
                  onChange={(e) => setWsDescription(e.target.value)}
                  className="cloud-input"
                />
              </div>

              <button
                type="submit"
                disabled={createMutation.isPending}
                className="cloud-btn-primary w-full"
              >
                {createMutation.isPending ? 'Creating...' : 'Create Workspace'}
              </button>
            </form>
          </div>

          <div className="cloud-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <KeyRound className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold cloud-text">Accept Workspace Invitation</h2>
                <p className="text-xs cloud-text-muted">Paste an invite link or token from your admin</p>
              </div>
            </div>

            <form onSubmit={handleAcceptInvite} className="space-y-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Invitation Link or Token *
                </label>
                <textarea
                  rows={4}
                  placeholder="http://localhost:5173/accept-invite?token=... or paste raw token"
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  className="cloud-input font-mono text-xs"
                  required
                />
              </div>

              <p className="text-[11px] cloud-text-muted">
                Note: You must be signed in with the exact email address ({user?.email}) that was invited.
              </p>

              <button
                type="submit"
                disabled={acceptMutation.isPending}
                className="cloud-btn-secondary w-full border-emerald-500/40 text-emerald-500 hover:bg-emerald-500/10"
              >
                {acceptMutation.isPending ? 'Validating...' : 'Join Workspace'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
