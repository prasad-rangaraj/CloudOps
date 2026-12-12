import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Save, Trash2 } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { workspaceService } from '../../services/workspaceService';
import { INCIDENT_ENVIRONMENTS, INCIDENT_PRIORITIES } from '../../utils/constants';
import { canDeleteWorkspace, isManagerRole } from '../../utils/permissions';

export const WorkspaceSettingsPage = () => {
  const { activeWorkspace, activeWorkspaceId, activeRole, refreshWorkspaces, selectWorkspace } =
    useWorkspace();
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [allowEngineersViewAll, setAllowEngineersViewAll] = useState(true);
  const [allowViewersViewAll, setAllowViewersViewAll] = useState(true);
  const [allowViewersComment, setAllowViewersComment] = useState(true);
  const [defaultPriority, setDefaultPriority] = useState('medium');
  const [defaultEnvironment, setDefaultEnvironment] = useState('production');
  const [confirmName, setConfirmName] = useState('');

  useEffect(() => {
    if (activeWorkspace) {
      setName(activeWorkspace.name || '');
      setDescription(activeWorkspace.description || '');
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
      settings: {
        allowEngineersViewAll,
        allowViewersViewAll,
        allowViewersComment,
        defaultPriority,
        defaultEnvironment,
      },
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-zinc-900 dark:text-white tracking-tight">Workspace Settings</h1>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          Configure workspace metadata, role visibility permissions, and incident defaults
        </p>
      </div>

      <form onSubmit={handleSave} className="cloud-card p-6 space-y-6">
        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">General Information</h2>
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Description</label>
            <textarea
              rows={3}
              value={description}
              disabled={!canEdit}
              onChange={(e) => setDescription(e.target.value)}
              className="cloud-input"
            />
          </div>
        </div>

        <div className="border-t border-[white/[0.08]] pt-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Member Permissions</h2>
          <label className="flex items-center justify-between gap-4 rounded-lg border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] px-4 py-3 text-xs">
            <div>
              <p className="font-medium text-zinc-800 dark:text-zinc-200">Engineers can view all team incidents</p>
              <p className="text-zinc-500 dark:text-zinc-400">
                When disabled, engineers only see incidents assigned to or reported by them.
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowEngineersViewAll}
              disabled={!canEdit}
              onChange={(e) => setAllowEngineersViewAll(e.target.checked)}
              className="h-4 w-4 accent-[#0A66FF]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-lg border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] px-4 py-3 text-xs">
            <div>
              <p className="font-medium text-zinc-800 dark:text-zinc-200">Viewers can view all workspace incidents</p>
              <p className="text-zinc-500 dark:text-zinc-400">
                When disabled, viewers can only view incidents they reported.
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowViewersViewAll}
              disabled={!canEdit}
              onChange={(e) => setAllowViewersViewAll(e.target.checked)}
              className="h-4 w-4 accent-[#0A66FF]"
            />
          </label>

          <label className="flex items-center justify-between gap-4 rounded-lg border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] px-4 py-3 text-xs">
            <div>
              <p className="font-medium text-zinc-800 dark:text-zinc-200">Viewers can add comments</p>
              <p className="text-zinc-500 dark:text-zinc-400">Allow reporters and viewers to post comments.</p>
            </div>
            <input
              type="checkbox"
              checked={allowViewersComment}
              disabled={!canEdit}
              onChange={(e) => setAllowViewersComment(e.target.checked)}
              className="h-4 w-4 accent-[#0A66FF]"
            />
          </label>
        </div>

        <div className="border-t border-[white/[0.08]] pt-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">Default Incident Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
              <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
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
        </div>

        {canEdit && (
          <div className="flex justify-end border-t border-[white/[0.08]] pt-4">
            <button type="submit" disabled={updateMutation.isPending} className="cloud-btn-primary">
              <Save className="h-4 w-4" />
              {updateMutation.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </form>

      {canDelete && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-6 space-y-4">
          <div className="flex items-center gap-2 text-red-400">
            <AlertTriangle className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Danger Zone — Delete Workspace</h2>
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300">
            Deleting <strong>{activeWorkspace?.name}</strong> permanently removes all incidents,
            comments, memberships, invitations, and activity logs. Type the workspace name below to
            confirm.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={`Type "${activeWorkspace?.name}" to confirm`}
              className="cloud-input flex-1"
            />
            <button
              type="button"
              disabled={confirmName !== activeWorkspace?.name || deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              className="cloud-btn-primary bg-red-600 hover:bg-red-500 disabled:opacity-40"
            >
              <Trash2 className="h-4 w-4" />
              Delete Workspace
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
