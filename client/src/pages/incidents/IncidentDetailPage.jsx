import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Edit3,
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
import { CreateIncidentModal } from '../../components/incidents/CreateIncidentModal';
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
  const [editOpen, setEditOpen] = useState(false);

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
          className="inline-flex items-center gap-2 text-xs font-medium cloud-text-muted hover:opacity-80 self-start"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Incidents
        </button>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {canManage && (
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="cloud-btn-secondary text-xs"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Details
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete ${incident.incidentNumber}? This cannot be undone.`)) {
                  deleteMutation.mutate();
                }
              }}
              className="cloud-btn-secondary text-xs text-red-400 border-red-500/30 hover:bg-red-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Incident
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          <div className="cloud-card p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-md cloud-surface border cloud-border px-2.5 py-1 font-mono text-xs font-semibold text-blue-400">
                {incident.incidentNumber}
              </span>
              <PriorityBadge priority={incident.priority} />
              <StatusBadge status={incident.status} />
              <span className="rounded-md cloud-surface border cloud-border px-2 py-0.5 text-xs capitalize cloud-text-muted">
                {incident.category}
              </span>
              <span className="rounded-md cloud-surface border cloud-border px-2 py-0.5 text-xs capitalize cloud-text-muted">
                {incident.environment}
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold cloud-text leading-snug">
              {incident.title}
            </h1>

            <div className="rounded-lg cloud-surface border cloud-border p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider cloud-text-muted mb-2">
                Description
              </h2>
              <p className="text-sm cloud-text whitespace-pre-wrap leading-relaxed">
                {incident.description}
              </p>
            </div>

            {incident.attachments?.length > 0 && (
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider cloud-text-muted mb-2 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5" />
                  Attachments ({incident.attachments.length})
                </h3>
                <div className="flex flex-wrap gap-3">
                  {incident.attachments.map((att) => {
                    const baseOrigin = import.meta.env.VITE_SOCKET_URL || '';
                    const href = att.url?.startsWith('http') ? att.url : `${baseOrigin}${att.url}`;
                    const isImage = att.mimeType?.startsWith('image/');
                    return (
                      <a
                        key={att._id || att.filename}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="group inline-flex flex-col gap-1.5 rounded-xl border cloud-border cloud-surface p-2 text-xs text-[#0A66FF] hover:border-[#0A66FF] transition"
                      >
                        {isImage && (
                          <img
                            src={href}
                            alt={att.originalName}
                            className="h-24 w-36 rounded-lg object-cover border cloud-border"
                          />
                        )}
                        <span className="inline-flex items-center gap-1.5 px-1">
                          <Paperclip className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate max-w-[140px]">{att.originalName}</span>
                        </span>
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
                  <p className="text-sm cloud-text whitespace-pre-wrap">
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
              <h2 className="text-sm font-semibold cloud-text">
                Discussion ({comments.length})
              </h2>
            </div>

            <div className="space-y-3">
              {comments.length === 0 ? (
                <p className="text-xs cloud-text-muted py-2">
                  No comments yet. Start investigating or leave an update for your team.
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment._id}
                    className="rounded-lg border cloud-border cloud-surface p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={comment.authorId?.name || 'User'} size="sm" />
                        <div>
                          <span className="text-xs font-semibold cloud-text">
                            {comment.authorId?.name}
                          </span>
                          {comment.authorId?.jobTitle && (
                            <span className="ml-2 text-[11px] cloud-text-muted">
                              {comment.authorId.jobTitle}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[11px] cloud-text-subtle">
                        {formatRelativeTime(comment.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm cloud-text whitespace-pre-wrap leading-relaxed">
                      {comment.content}
                    </p>
                    {comment.mentions?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {comment.mentions.map((m) => (
                          <span
                            key={m._id}
                            className="rounded bg-[#0A66FF]/15 px-2 py-0.5 text-[11px] text-[#0A66FF]"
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

            {canComment ? (
              <form onSubmit={handleAddComment} className="border-t cloud-border pt-4 space-y-3">
                <textarea
                  rows={3}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && commentText.trim()) {
                      e.preventDefault();
                      handleAddComment(e);
                    }
                  }}
                  placeholder="Write an investigation update or reply... (Ctrl+Enter to post)"
                  className="cloud-input"
                />

                {members.length > 1 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] cloud-text-muted mr-1">Mention:</span>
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
                                ? 'border-[#0A66FF] bg-[#0A66FF]/20 text-[#0A66FF]'
                                : 'cloud-border cloud-surface cloud-text-muted hover:cloud-text'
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
            ) : (
              <p className="border-t cloud-border pt-3 text-xs cloud-text-muted">
                Commenting is restricted for viewers in this workspace&apos;s settings.
              </p>
            )}
          </div>

          {/* Activity Timeline */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#0A66FF]" />
              <h2 className="text-sm font-semibold cloud-text">Activity Timeline</h2>
            </div>
            <div className="space-y-3">
              {activities.map((act) => (
                <div key={act._id} className="flex items-start gap-3 text-xs">
                  <span className="mt-1.5 h-2 w-2 rounded-full bg-[#0A66FF] shrink-0" />
                  <div className="flex-1">
                    <p className="cloud-text">
                      <strong>{act.actorId?.name}</strong> {act.description}
                    </p>
                    <p className="text-[11px] cloud-text-subtle mt-0.5">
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
            <h2 className="text-xs font-semibold uppercase tracking-wider cloud-text-muted">
              Incident Details
            </h2>

            <div>
              <label className="block text-xs cloud-text-muted mb-1.5">Status</label>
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
              <label className="block text-xs cloud-text-muted mb-1.5">Priority</label>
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
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs cloud-text-muted">Assigned Engineer</label>
                {role === 'engineer' && !incident.assigneeId && (
                  <button
                    type="button"
                    disabled={updateMutation.isPending}
                    onClick={() => updateMutation.mutate({ assigneeId: user?._id })}
                    className="text-[11px] font-medium text-[#0A66FF] hover:underline"
                  >
                    Assign to me
                  </button>
                )}
              </div>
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

            <div className="border-t cloud-border pt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Reporter</span>
                <div className="flex items-center gap-2">
                  <Avatar name={incident.reporterId?.name || 'U'} size="xs" />
                  <span className="cloud-text font-medium">{incident.reporterId?.name}</span>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Created</span>
                <span className="cloud-text">{formatDateTime(incident.createdAt)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Last Updated</span>
                <span className="cloud-text">{formatDateTime(incident.updatedAt)}</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Due Date</span>
                <span
                  className={
                    incident.dueDate &&
                    incident.status !== 'resolved' &&
                    new Date(incident.dueDate) < new Date()
                      ? 'font-semibold text-[#EE3170]'
                      : 'cloud-text'
                  }
                >
                  {formatDateOnly(incident.dueDate)}
                  {incident.dueDate &&
                    incident.status !== 'resolved' &&
                    new Date(incident.dueDate) < new Date() &&
                    ' (Overdue)'}
                </span>
              </div>

              {incident.resolvedAt && (
                <div className="flex items-center justify-between">
                  <span className="cloud-text-muted">Resolved At</span>
                  <span className="text-emerald-400">{formatDateTime(incident.resolvedAt)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CreateIncidentModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        initialData={incident}
      />
    </div>
  );
};
