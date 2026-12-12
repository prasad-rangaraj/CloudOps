import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Check,
  Copy,
  Link2,
  MailPlus,
  Search,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { workspaceService } from '../../services/workspaceService';
import { Avatar } from '../../components/common/Avatar';
import { RoleBadge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { Modal } from '../../components/common/Modal';
import { formatDateOnly, formatRelativeTime } from '../../utils/formatters';
import { canManageMembers } from '../../utils/permissions';

export const TeamPage = () => {
  const { user } = useAuth();
  const { activeWorkspace, activeWorkspaceId, activeRole } = useWorkspace();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('engineer');
  const [generatedInviteUrl, setGeneratedInviteUrl] = useState('');
  const [copied, setCopied] = useState(false);

  const canManage = canManageMembers(activeRole);

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['members', activeWorkspaceId, debouncedSearch],
    queryFn: () => workspaceService.listMembers(activeWorkspaceId, debouncedSearch),
    enabled: Boolean(activeWorkspaceId),
  });

  const { data: invitations = [] } = useQuery({
    queryKey: ['invitations', activeWorkspaceId],
    queryFn: () => workspaceService.listInvitations(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId && canManage),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['workspace-activities', activeWorkspaceId],
    queryFn: () => workspaceService.listActivities(activeWorkspaceId, 15),
    enabled: Boolean(activeWorkspaceId),
  });

  const inviteMutation = useMutation({
    mutationFn: (payload) => workspaceService.createInvitation(activeWorkspaceId, payload),
    onSuccess: (data) => {
      setGeneratedInviteUrl(data.inviteUrl);
      setInviteEmail('');
      queryClient.invalidateQueries({ queryKey: ['invitations', activeWorkspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspace-activities', activeWorkspaceId] });
      toast.success('Invitation link generated!');
    },
    onError: (err) => toast.error(err.message),
  });

  const revokeMutation = useMutation({
    mutationFn: (invId) => workspaceService.revokeInvitation(activeWorkspaceId, invId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations', activeWorkspaceId] });
      toast.success('Invitation revoked');
    },
    onError: (err) => toast.error(err.message),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }) =>
      workspaceService.updateMemberRole(activeWorkspaceId, userId, role),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members', activeWorkspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspace-activities', activeWorkspaceId] });
      toast.success('Member role updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const removeMutation = useMutation({
    mutationFn: (userId) => workspaceService.removeMember(activeWorkspaceId, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['members', activeWorkspaceId] });
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      toast.success('Member removed from workspace');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCopy = async () => {
    if (!generatedInviteUrl) return;
    await navigator.clipboard.writeText(generatedInviteUrl);
    setCopied(true);
    toast.success('Invite link copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInviteSubmit = (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    inviteMutation.mutate({ email: inviteEmail.trim(), role: inviteRole });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Team & Access Control</h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Manage members, roles, and invitations for {activeWorkspace?.name}
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => {
              setGeneratedInviteUrl('');
              setInviteOpen(true);
            }}
            className="cloud-btn-primary self-start sm:self-auto"
          >
            <MailPlus className="h-4 w-4" />
            Invite Member
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Members List */}
          <div className="cloud-card overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[white/[0.08]] px-5 py-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#0A66FF]" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Workspace Members ({members.length})
                </h2>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search members..."
                  className="cloud-input pl-8 py-1.5 text-xs"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="p-5">
                <LoadingSkeleton rows={4} />
              </div>
            ) : (
              <div className="divide-y divide-[white/[0.08]]">
                {members.map((member) => {
                  const isOwner = member.role === 'owner';
                  const isSelf = member.user._id === user?._id;
                  const canModifyTarget =
                    canManage &&
                    !isOwner &&
                    !isSelf &&
                    !(activeRole === 'admin' && member.role === 'admin');

                  return (
                    <div
                      key={member._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={member.user.name} src={member.user.avatar} size="md" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
                              {member.user.name}
                              {isSelf && (
                                <span className="ml-1.5 text-[11px] font-normal text-zinc-500 dark:text-zinc-400">
                                  (You)
                                </span>
                              )}
                            </p>
                            <RoleBadge role={member.role} />
                          </div>
                          <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">{member.user.email}</p>
                          <p className="text-[11px] text-zinc-500 mt-0.5">
                            Joined {formatDateOnly(member.joinedAt)} · Assigned:{' '}
                            {member.stats?.assignedCount || 0} · Resolved:{' '}
                            {member.stats?.resolvedCount || 0}
                          </p>
                        </div>
                      </div>

                      {canModifyTarget && (
                        <div className="flex items-center gap-2 self-end sm:self-center">
                          <select
                            value={member.role}
                            onChange={(e) =>
                              roleMutation.mutate({
                                userId: member.user._id,
                                role: e.target.value,
                              })
                            }
                            className="cloud-input py-1 text-xs w-28"
                            aria-label={`Change role for ${member.user.name}`}
                          >
                            {activeRole === 'owner' && <option value="admin">Admin</option>}
                            <option value="engineer">Engineer</option>
                            <option value="viewer">Viewer</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Remove ${member.user.name} from ${activeWorkspace?.name}?`
                                )
                              ) {
                                removeMutation.mutate(member.user._id);
                              }
                            }}
                            className="rounded-lg border border-[white/[0.08]] p-1.5 text-zinc-500 dark:text-zinc-400 hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-400"
                            title="Remove member"
                          >
                            <UserMinus className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pending Invitations */}
          {canManage && (
            <div className="cloud-card overflow-hidden">
              <div className="border-b border-[white/[0.08]] px-5 py-4 flex items-center gap-2">
                <Link2 className="h-4 w-4 text-emerald-400" />
                <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                  Pending Invitations ({invitations.length})
                </h2>
              </div>
              {invitations.length === 0 ? (
                <p className="px-5 py-6 text-xs text-zinc-500 dark:text-zinc-400">
                  No pending invitations. Click &quot;Invite Member&quot; to generate an invite link.
                </p>
              ) : (
                <div className="divide-y divide-[white/[0.08]]">
                  {invitations.map((inv) => (
                    <div
                      key={inv._id}
                      className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">{inv.email}</span>
                          <RoleBadge role={inv.role} />
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">
                          Invited by {inv.invitedBy?.name} · Expires {formatDateOnly(inv.expiresAt)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => revokeMutation.mutate(inv._id)}
                        className="rounded-lg p-1.5 text-zinc-500 dark:text-zinc-400 hover:bg-red-500/10 hover:text-red-400"
                        title="Revoke invitation"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Member Activity Sidebar */}
        <div className="cloud-card p-5 h-fit">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white mb-4">Recent Team Activity</h2>
          {activities.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">No activity recorded yet.</p>
          ) : (
            <div className="space-y-3.5 max-h-[480px] overflow-y-auto pr-1">
              {activities.map((act) => (
                <div key={act._id} className="flex items-start gap-2.5 text-xs">
                  <Avatar name={act.actorId?.name || 'U'} size="xs" className="mt-0.5" />
                  <div>
                    <p className="text-zinc-800 dark:text-zinc-200 leading-snug">
                      <span className="font-semibold">{act.actorId?.name}</span>{' '}
                      <span className="text-zinc-500 dark:text-zinc-400">{act.description}</span>
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite Team Member"
        subtitle="Generate a secure, expiring invitation link for your workspace"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleInviteSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Invitee Email Address *
            </label>
            <input
              type="email"
              placeholder="engineer@company.com"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              className="cloud-input"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Workspace Role *
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="cloud-input"
            >
              <option value="admin">Admin — Manage incidents, priorities & members</option>
              <option value="engineer">Engineer — Investigate, update status & resolve</option>
              <option value="viewer">Reporter / Viewer — Report issues & comment</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={inviteMutation.isPending}
            className="cloud-btn-primary w-full"
          >
            {inviteMutation.isPending ? 'Generating Invite...' : 'Generate Invitation Link'}
          </button>
        </form>

        {generatedInviteUrl && (
          <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-2.5">
            <p className="text-xs font-semibold text-emerald-400">
              Invitation link ready! Share this link with your teammate:
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={generatedInviteUrl}
                className="cloud-input font-mono text-xs flex-1"
              />
              <button type="button" onClick={handleCopy} className="cloud-btn-secondary text-xs">
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
