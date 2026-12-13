import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Check,
  Copy,
  Layers,
  Lock,
  Save,
  Shield,
  Sliders,
  Trash2,
  Users,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { analyticsService } from '../../services/analyticsService';
import { workspaceService } from '../../services/workspaceService';
import { RoleBadge } from '../../components/common/Badge';
import { AppleSwitch, SettingsNav } from '../../components/settings/SettingsNav';
import { INCIDENT_ENVIRONMENTS, INCIDENT_PRIORITIES, WORKSPACE_ROLES } from '../../utils/constants';
import { formatDateOnly } from '../../utils/formatters';
import { canDeleteWorkspace, isManagerRole } from '../../utils/permissions';

export const WorkspaceSettingsPage = () => {
  const { activeWorkspace, activeWorkspaceId, activeRole, refreshWorkspaces, selectWorkspace } =
    useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [logo, setLogo] = useState('');
  const [allowEngineersViewAll, setAllowEngineersViewAll] = useState(true);
  const [allowViewersViewAll, setAllowViewersViewAll] = useState(true);
  const [allowViewersComment, setAllowViewersComment] = useState(true);
  const [defaultPriority, setDefaultPriority] = useState('medium');
  const [defaultEnvironment, setDefaultEnvironment] = useState('production');
  const [confirmName, setConfirmName] = useState('');
  const [copiedId, setCopiedId] = useState(false);

  const { data: analytics } = useQuery({
    queryKey: ['analytics', activeWorkspaceId],
    queryFn: () => analyticsService.getWorkspaceAnalytics(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId),
  });

  useEffect(() => {
    if (activeWorkspace) {
      setName(activeWorkspace.name || '');
      setDescription(activeWorkspace.description || '');
      setLogo(activeWorkspace.logo || '');
      setAllowEngineersViewAll(activeWorkspace.settings?.allowEngineersViewAll !== false);
      setAllowViewersViewAll(activeWorkspace.settings?.allowViewersViewAll !== false);
      setAllowViewersComment(activeWorkspace.settings?.allowViewersComment !== false);
      setDefaultPriority(activeWorkspace.settings?.defaultPriority || 'medium');
      setDefaultEnvironment(activeWorkspace.settings?.defaultEnvironment || 'production');
    }
  }, [activeWorkspace]);

  const canEdit = isManagerRole(activeRole);
  const canDelete = canDeleteWorkspace(activeRole);

  const updateMutation = useMutation({
    mutationFn: (payload) => workspaceService.updateWorkspace(activeWorkspaceId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await refreshWorkspaces();
      toast.success('Workspace settings saved');
    },
    onError: (err) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: () => workspaceService.deleteWorkspace(activeWorkspaceId),
    onSuccess: async () => {
      selectWorkspace(null);
      await queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      await refreshWorkspaces();
      toast.success('Workspace deleted permanently');
      navigate('/onboarding');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleSave = (e) => {
    e.preventDefault();
    updateMutation.mutate({
      name: name.trim(),
      description: description.trim(),
      logo: logo.trim() || null,
      settings: {
        allowEngineersViewAll,
        allowViewersViewAll,
        allowViewersComment,
        defaultPriority,
        defaultEnvironment,
      },
    });
  };

  const handleCopySlug = async () => {
    if (!activeWorkspace?._id) return;
    await navigator.clipboard.writeText(activeWorkspace._id);
    setCopiedId(true);
    toast.success('Workspace ID copied');
    setTimeout(() => setCopiedId(false), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold cloud-text tracking-tight">
            Workspace Settings
          </h1>
          <p className="text-xs cloud-text-muted mt-0.5">
            Configure branding, member visibility policies, and incident triage defaults
          </p>
        </div>
        <SettingsNav />
      </div>

      {/* Main 12-Col Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 Cols: Settings Form */}
        <form onSubmit={handleSave} className="lg:col-span-8 space-y-5">
          {/* General & Branding */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-[#0A66FF]" />
                <h2 className="text-base font-medium cloud-text">General &amp; Branding</h2>
              </div>
              {!canEdit && (
                <span className="inline-flex items-center gap-1 rounded-full cloud-surface px-2.5 py-1 text-[11px] cloud-text-muted">
                  <Lock className="h-3 w-3" /> Read-only ({activeRole})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Workspace Name
                </label>
                <input
                  type="text"
                  value={name}
                  disabled={!canEdit}
                  onChange={(e) => setName(e.target.value)}
                  className="cloud-input"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Workspace Logo URL <span className="cloud-text-subtle">(optional)</span>
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="url"
                    value={logo}
                    disabled={!canEdit}
                    onChange={(e) => setLogo(e.target.value)}
                    placeholder="https://example.com/logo.png"
                    className="cloud-input flex-1"
                  />
                  {logo && (
                    <img
                      src={logo}
                      alt="Workspace logo preview"
                      className="h-10 w-10 rounded-xl object-cover border cloud-border shrink-0"
                    />
                  )}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium cloud-text-muted mb-1.5">Description</label>
              <textarea
                rows={3}
                value={description}
                disabled={!canEdit}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the services, environments, or teams managed in this workspace..."
                className="cloud-input"
              />
            </div>
          </div>

          {/* Permissions & Visibility */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#EE3170]" />
              <h2 className="text-base font-medium cloud-text">Role &amp; Visibility Policies</h2>
            </div>

            <div className="space-y-3">
              <AppleSwitch
                checked={allowEngineersViewAll}
                disabled={!canEdit}
                onChange={setAllowEngineersViewAll}
                label="Engineers can view all team incidents"
                description="When disabled, engineers only see incidents assigned to or reported by them."
              />

              <AppleSwitch
                checked={allowViewersViewAll}
                disabled={!canEdit}
                onChange={setAllowViewersViewAll}
                label="Viewers can view all workspace incidents"
                description="When disabled, reporters and viewers only see incidents they created."
              />

              <AppleSwitch
                checked={allowViewersComment}
                disabled={!canEdit}
                onChange={setAllowViewersComment}
                label="Viewers can collaborate in comments"
                description="Allow reporters and viewers to reply and add context on incident threads."
              />
            </div>
          </div>

          {/* Default Incident Settings */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-emerald-500" />
              <h2 className="text-base font-medium cloud-text">Incident Creation Defaults</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Default Priority
                </label>
                <select
                  value={defaultPriority}
                  disabled={!canEdit}
                  onChange={(e) => setDefaultPriority(e.target.value)}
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
                <label className="block text-xs font-medium cloud-text-muted mb-1.5">
                  Default Environment
                </label>
                <select
                  value={defaultEnvironment}
                  disabled={!canEdit}
                  onChange={(e) => setDefaultEnvironment(e.target.value)}
                  className="cloud-input"
                >
                  {INCIDENT_ENVIRONMENTS.map((env) => (
                    <option key={env.value} value={env.value}>
                      {env.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {canEdit && (
              <div className="flex justify-end border-t cloud-border pt-4">
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="cloud-btn-primary"
                >
                  <Save className="h-4 w-4" />
                  {updateMutation.isPending ? 'Saving...' : 'Save Workspace Settings'}
                </button>
              </div>
            )}
          </div>
        </form>

        {/* Right 4 Cols: Snapshot, Roles Reference & Danger Zone */}
        <div className="lg:col-span-4 space-y-5">
          {/* Workspace Snapshot */}
          <div className="cloud-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-medium cloud-text">Workspace Overview</h2>
              {activeRole && <RoleBadge role={activeRole} />}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl cloud-surface p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] cloud-text-muted">
                  <Users className="h-3.5 w-3.5 text-[#0A66FF]" />
                  Members
                </div>
                <p className="mt-1.5 text-2xl font-semibold cloud-text tabular-nums">
                  {activeWorkspace?.memberCount || 1}
                </p>
              </div>

              <div className="rounded-2xl cloud-surface p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] cloud-text-muted">
                  <Layers className="h-3.5 w-3.5 text-[#EE3170]" />
                  Incidents
                </div>
                <p className="mt-1.5 text-2xl font-semibold cloud-text tabular-nums">
                  {analytics?.kpis?.totalIncidents ?? 0}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs pt-1">
              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Slug</span>
                <span className="font-mono cloud-text">{activeWorkspace?.slug}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="cloud-text-muted">Created</span>
                <span className="cloud-text">{formatDateOnly(activeWorkspace?.createdAt)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="cloud-text-muted">Workspace ID</span>
                <button
                  type="button"
                  onClick={handleCopySlug}
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0A66FF] hover:underline"
                >
                  {activeWorkspace?._id?.slice(-8)}
                  {copiedId ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t cloud-border">
              <button
                type="button"
                onClick={() => navigate('/team')}
                className="cloud-btn-secondary text-xs py-2"
              >
                Manage Team
              </button>
              <button
                type="button"
                onClick={() => navigate('/onboarding')}
                className="cloud-btn-secondary text-xs py-2"
              >
                Switch / New <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>

          {/* Role Capabilities Reference */}
          <div className="cloud-card p-6 space-y-3">
            <h2 className="text-sm font-semibold cloud-text">Role Permission Matrix</h2>
            <div className="space-y-2">
              {WORKSPACE_ROLES.map((item) => (
                <div key={item.value} className="rounded-xl cloud-surface px-3.5 py-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold cloud-text">{item.label}</span>
                    <RoleBadge role={item.value} />
                  </div>
                  <p className="mt-1 text-[11px] cloud-text-muted">{item.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Danger Zone */}
          {canDelete ? (
            <div className="rounded-[22px] border border-[#EE3170]/35 bg-[#EE3170]/5 p-6 space-y-3.5">
              <div className="flex items-center gap-2 text-[#EE3170]">
                <AlertTriangle className="h-4 w-4" />
                <h2 className="text-sm font-semibold">Danger Zone</h2>
              </div>
              <p className="text-xs cloud-text-muted leading-relaxed">
                Deleting <strong className="cloud-text">{activeWorkspace?.name}</strong> removes
                all incidents, comments, members, and activity logs permanently. Type{' '}
                <strong className="cloud-text">{activeWorkspace?.name}</strong> to confirm.
              </p>
              <input
                type="text"
                value={confirmName}
                onChange={(e) => setConfirmName(e.target.value)}
                placeholder={`Type "${activeWorkspace?.name}"`}
                className="cloud-input"
              />
              <button
                type="button"
                disabled={confirmName !== activeWorkspace?.name || deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
                className="cloud-btn-primary w-full bg-[#EE3170] hover:bg-[#D91B5C] disabled:opacity-40"
              >
                <Trash2 className="h-4 w-4" />
                Delete Workspace Permanently
              </button>
            </div>
          ) : (
            <div className="cloud-card p-5 text-xs cloud-text-muted">
              Only the <strong className="cloud-text">Workspace Owner</strong> can permanently
              delete this workspace.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
