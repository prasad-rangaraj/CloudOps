import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { incidentService } from '../../services/incidentService';
import { workspaceService } from '../../services/workspaceService';
import { Avatar } from '../../components/common/Avatar';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { INCIDENT_PRIORITIES, INCIDENT_STATUSES } from '../../utils/constants';
import { formatDateOnly, formatDateTime, formatRelativeTime } from '../../utils/formatters';
import {
  canAssignIncidents,
  canCommentOnIncident,
  canDeleteIncidents,
  canUpdateIncidentStatus,
} from '../../utils/permissions';

export const IncidentDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { activeWorkspace, activeWorkspaceId, activeRole } = useWorkspace();
  const toast = useToast();
  const queryClient = useQueryClient();

  const [commentText, setCommentText] = useState('');
  const [selectedMentions, setSelectedMentions] = useState([]);
  const [resolutionDraft, setResolutionDraft] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['incident', id],
    queryFn: () => incidentService.getIncident(id),
    enabled: Boolean(id),
  });

  const incident = data?.incident;
  const role = data?.role || activeRole;

  useEffect(() => {
    if (incident) {
      setResolutionDraft(incident.resolution || '');
    }
  }, [incident]);

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', id],
    queryFn: () => incidentService.listComments(id),
    enabled: Boolean(id && incident),
  });

  const { data: activities = [] } = useQuery({
    queryKey: ['incident-activities', id],
    queryFn: () => incidentService.listActivities(id),
    enabled: Boolean(id && incident),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['members', incident?.workspaceId || activeWorkspaceId],
    queryFn: () => workspaceService.listMembers(incident?.workspaceId || activeWorkspaceId),
    enabled: Boolean(incident?.workspaceId || activeWorkspaceId),
  });

  const updateMutation = useMutation({
    mutationFn: (payload) => incidentService.updateIncident(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incident', id] });
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['incident-activities', id] });
      toast.success('Incident updated');
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => incidentService.deleteIncident(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Incident deleted');
      navigate('/incidents');
    },
    onError: (err) => toast.error(err.message),
  });

  const commentMutation = useMutation({
    mutationFn: (payload) => incidentService.addComment(id, payload),
    onSuccess: () => {
      setCommentText('');
      setSelectedMentions([]);
      queryClient.invalidateQueries({ queryKey: ['comments', id] });
      queryClient.invalidateQueries({ queryKey: ['incident-activities', id] });
      toast.success('Comment posted');
    },
    onError: (err) => toast.error(err.message),
  });

  if (isLoading) return <LoadingSkeleton rows={8} />;

  if (error || !incident) {
    return (
      <div className="cloud-card p-6 space-y-3">
        <p className="text-sm text-red-400">{error?.message || 'Incident not found'}</p>
        <button type="button" onClick={() => navigate('/incidents')} className="cloud-btn-secondary text-xs">
          Back to Incidents
        </button>
      </div>
    );
  }

  const canManage = canAssignIncidents(role);
  const canChangeStatus = canUpdateIncidentStatus(role, incident, user?._id);
  const canComment = canCommentOnIncident(role, activeWorkspace?.settings);
  const canDelete = canDeleteIncidents(role);

  const handleAddComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    commentMutation.mutate({
      content: commentText.trim(),
      mentions: selectedMentions,
    });
  };

  const toggleMention = (uid) => {
    setSelectedMentions((prev) =>
      prev.includes(uid) ? prev.filter((item) => item !== uid) : [...prev, uid]
    );
  };

  const handleSaveResolution = (e) => {
    e.preventDefault();
    updateMutation.mutate({
      status: 'resolved',
      resolution: resolutionDraft.trim() || 'Resolved by engineering team.',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/incidents')}
          className="inline-flex items-center gap-2 text-xs font-medium text-zinc-500 dark:text-zinc-400 hover:text-white self-start"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Incidents
        </button>

        {canDelete && (
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Delete ${incident.incidentNumber}? This cannot be undone.`)) {
                deleteMutation.mutate();
              }
            }}
            className="cloud-btn-secondary text-xs text-red-400 border-red-500/30 hover:bg-red-500/10 self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Incident
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="cloud-card p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md bg-[#F2F2F7] dark:bg-[#202227] border border-[white/[0.08]] px-2.5 py-1 font-mono text-xs font-semibold text-blue-400">
                {incident.incidentNumber}
              </span>
              <PriorityBadge priority={incident.priority} />
              <StatusBadge status={incident.status} />
              <span className="rounded-md bg-[#F2F2F7] dark:bg-[#202227] border border-[white/[0.08]] px-2 py-0.5 text-xs capitalize text-zinc-700 dark:text-zinc-300">
                {incident.category}
              </span>
              <span className="rounded-md bg-[#F2F2F7] dark:bg-[#202227] border border-[white/[0.08]] px-2 py-0.5 text-xs capitalize text-zinc-700 dark:text-zinc-300">
                {incident.environment}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold text-zinc-900 dark:text-white leading-snug">
              {incident.title}
            </h1>

            <div className="rounded-lg bg-[#F2F2F7] dark:bg-[#202227] border border-[white/[0.08]] p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                Description
              </h2>
              <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {incident.description}
              </p>
            </div>

            {incident.attachments?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachments ({incident.attachments.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {incident.attachments.map((att) => {
                    const baseOrigin = import.meta.env.VITE_SOCKET_URL || '';
                    const href = att.url?.startsWith('http') ? att.url : `${baseOrigin}${att.url}`;
                    return (
                      <a
                        key={att._id || att.filename}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-lg border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] px-3 py-1.5 text-xs text-blue-400 hover:border-[#0A66FF]"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        {att.originalName}
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Resolution Box */}
            {(incident.resolution || canChangeStatus) && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-4 w-4" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider">
                    Resolution Summary
                  </h3>
                </div>
                {canChangeStatus ? (
                  <form onSubmit={handleSaveResolution} className="space-y-2.5">
                    <textarea
                      rows={3}
                      value={resolutionDraft}
                      onChange={(e) => setResolutionDraft(e.target.value)}
                      placeholder="Document root cause and fix applied before resolving..."
                      className="cloud-input"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={updateMutation.isPending}
                        className="cloud-btn-primary bg-emerald-600 hover:bg-emerald-500 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {incident.status === 'resolved'
                          ? 'Update Resolution Notes'
                          : 'Save & Mark Resolved'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                    {incident.resolution || 'No resolution details recorded yet.'}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Comments */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#0A66FF]" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">
                Discussion ({comments.length})
              </h2>
            </div>

            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="text-xs text-zinc-500 dark:text-zinc-400 py-2">
                  No comments yet. Start investigating or leave an update for your team.
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment._id}
                    className="rounded-lg border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={comment.authorId?.name || 'User'} size="sm" />
                        <div>
                          <span className="text-xs font-semibold text-zinc-900 dark:text-white">
                            {comment.authorId?.name}
                          </span>
                          {comment.authorId?.jobTitle && (
                            <span className="ml-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                              {comment.authorId.jobTitle}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] text-zinc-500">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                      {comment.content}
                    </p>
                    {comment.mentions?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {comment.mentions.map((m) => (
                          <span
                            key={m._id}
                            className="rounded bg-[#0A66FF]/15 px-2 py-0.5 text-[11px] text-blue-300"
                          >
                            @{m.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>

            {canComment && (
              <form onSubmit={handleAddComment} className="border-t border-[white/[0.08]] pt-4 space-y-3">
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write an investigation update or reply..."
                  className="cloud-input"
                />

                {members.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500 dark:text-zinc-400 mr-1">Mention:</span>
                    {members
                      .filter((m) => m.user._id !== user?._id)
                      .map((m) => {
                        const active = selectedMentions.includes(m.user._id);
                        return (
                          <button
                            key={m.user._id}
                            type="button"
                            onClick={() => toggleMention(m.user._id)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] border transition ${
                              active
                                ? 'border-[#0A66FF] bg-[#0A66FF]/20 text-blue-300'
                                : 'border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:text-zinc-200'
                            }`}
                          >
                            @{m.user.name}
                          </button>
                        );
                      })}
                  </div>
                )}

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={commentMutation.isPending || !commentText.trim()}
                    className="cloud-btn-primary text-xs"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {commentMutation.isPending ? 'Posting...' : 'Post Comment'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#0A66FF]" />
              <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Activity Timeline</h2>
            </div>
            <div className="space-y-3">
              {activities.map((act) => (
                <div key={act._id} className="flex items-start gap-3 text-xs">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#0A66FF] shrink-0" />
                  <div className="flex-1">
                    <p className="text-zinc-800 dark:text-zinc-200">
                      <strong>{act.actorId?.name}</strong> {act.description}
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {formatDateTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-4">
          <div className="cloud-card p-5 space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              Incident Details
            </h2>

            <div>
              <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">Status</label>
              <select
                value={incident.status}
                disabled={!canChangeStatus || updateMutation.isPending}
                onChange={(e) => updateMutation.mutate({ status: e.target.value })}
                className="cloud-input"
              >
                {INCIDENT_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">Priority</label>
              <select
                value={incident.priority}
                disabled={!canManage || updateMutation.isPending}
                onChange={(e) => updateMutation.mutate({ priority: e.target.value })}
                className="cloud-input"
              >
                {INCIDENT_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">Assigned Engineer</label>
              <select
                value={incident.assigneeId?._id || ''}
                disabled={!canManage || updateMutation.isPending}
                onChange={(e) =>
                  updateMutation.mutate({ assigneeId: e.target.value || null })
                }
                className="cloud-input"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user._id} value={m.user._id}>
                    {m.user.name} ({m.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="border-t border-[white/[0.08]] pt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Reporter</span>
                <div className="flex items-center gap-2">
                  <Avatar name={incident.reporterId?.name || 'U'} size="xs" />
                  <span className="text-zinc-800 dark:text-zinc-200 font-medium">{incident.reporterId?.name}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Created</span>
                <span className="text-zinc-800 dark:text-zinc-200">{formatDateTime(incident.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Last Updated</span>
                <span className="text-zinc-800 dark:text-zinc-200">{formatDateTime(incident.updatedAt)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-zinc-500 dark:text-zinc-400">Due Date</span>
                <span className="text-zinc-800 dark:text-zinc-200">{formatDateOnly(incident.dueDate)}</span>
              </div>

              {incident.resolvedAt && (
                <div className="flex items-center justify-between">
                  <span className="text-zinc-500 dark:text-zinc-400">Resolved At</span>
                  <span className="text-emerald-400">{formatDateTime(incident.resolvedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
