import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Paperclip, X } from 'lucide-react';
import { Modal } from '../common/Modal';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { incidentService } from '../../services/incidentService';
import { workspaceService } from '../../services/workspaceService';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_ENVIRONMENTS,
  INCIDENT_PRIORITIES,
} from '../../utils/constants';
import { canAssignIncidents } from '../../utils/permissions';

const createIncidentFormSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(200),
  description: z.string().trim().min(5, 'Description must be at least 5 characters').max(5000),
  priority: z.enum(['critical', 'high', 'medium', 'low']),
  category: z.enum([
    'backend',
    'frontend',
    'database',
    'infrastructure',
    'deployment',
    'security',
    'network',
  ]),
  environment: z.enum(['development', 'testing', 'staging', 'production']),
  assigneeId: z.string().optional(),
  dueDate: z.string().optional(),
});

export const CreateIncidentModal = ({ isOpen, onClose, initialData = null }) => {
  const { activeWorkspace, activeWorkspaceId, activeRole } = useWorkspace();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [files, setFiles] = useState([]);

  const isEdit = Boolean(initialData?._id);
  const canAssign = canAssignIncidents(activeRole);

  const { data: members = [] } = useQuery({
    queryKey: ['members', activeWorkspaceId],
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId && isOpen),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createIncidentFormSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: activeWorkspace?.settings?.defaultPriority || 'medium',
      category: 'backend',
      environment: activeWorkspace?.settings?.defaultEnvironment || 'production',
      assigneeId: '',
      dueDate: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          title: initialData.title || '',
          description: initialData.description || '',
          priority: initialData.priority || 'medium',
          category: initialData.category || 'backend',
          environment: initialData.environment || 'production',
          assigneeId: initialData.assigneeId?._id || initialData.assigneeId || '',
          dueDate: initialData.dueDate ? new Date(initialData.dueDate).toISOString().slice(0, 10) : '',
        });
      } else {
        reset({
          title: '',
          description: '',
          priority: activeWorkspace?.settings?.defaultPriority || 'medium',
          category: 'backend',
          environment: activeWorkspace?.settings?.defaultEnvironment || 'production',
          assigneeId: '',
          dueDate: '',
        });
      }
      setFiles([]);
    }
  }, [isOpen, initialData, activeWorkspace, reset]);

  const mutation = useMutation({
    mutationFn: (values) => {
      if (isEdit) {
        return incidentService.updateIncident(initialData._id, {
          ...values,
          assigneeId: canAssign ? values.assigneeId || null : undefined,
          dueDate: values.dueDate || null,
        });
      }
      return incidentService.createIncident(activeWorkspaceId, {
        ...values,
        assigneeId: canAssign && values.assigneeId ? values.assigneeId : undefined,
        dueDate: values.dueDate || undefined,
        attachments: files,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      if (isEdit) {
        queryClient.invalidateQueries({ queryKey: ['incident', initialData._id] });
      }
      toast.success(isEdit ? 'Incident updated successfully' : 'Incident created successfully');
      onClose();
    },
    onError: (err) => {
      toast.error(err.message || 'Failed to save incident');
    },
  });

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEdit ? `Edit ${initialData.incidentNumber}` : 'Report New Incident'}
      subtitle={
        activeWorkspace
          ? `Workspace: ${activeWorkspace.name}`
          : 'Log a technical issue for triage and resolution'
      }
    >
      <form onSubmit={handleSubmit((vals) => mutation.mutate(vals))} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Incident Title <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g., Payment gateway returning HTTP 502"
            className="cloud-input"
            {...register('title')}
          />
          {errors.title && <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
            Description <span className="text-red-400">*</span>
          </label>
          <textarea
            rows={4}
            placeholder="Describe observed symptoms, affected endpoints, error logs, or steps to reproduce..."
            className="cloud-input resize-y"
            {...register('description')}
          />
          {errors.description && (
            <p className="mt-1 text-xs text-red-400">{errors.description.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Priority *</label>
            <select className="cloud-input" {...register('priority')}>
              {INCIDENT_PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Category *</label>
            <select className="cloud-input" {...register('category')}>
              {INCIDENT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Environment</label>
            <select className="cloud-input" {...register('environment')}>
              {INCIDENT_ENVIRONMENTS.map((env) => (
                <option key={env.value} value={env.value}>
                  {env.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Assignee {!canAssign && <span className="text-zinc-500">(Admins only)</span>}
            </label>
            <select className="cloud-input" disabled={!canAssign} {...register('assigneeId')}>
              <option value="">Unassigned</option>
              {members.map((m) => (
                <option key={m.user._id} value={m.user._id}>
                  {m.user.name} ({m.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">Due Date</label>
            <input type="date" className="cloud-input" {...register('dueDate')} />
          </div>
        </div>

        {!isEdit && (
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5">
              Attachments <span className="text-zinc-500">(optional, up to 5 files, max 5MB)</span>
            </label>
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[white/[0.08]] bg-[#F5F5F7] dark:bg-[#0E0F12] px-4 py-3 text-xs text-zinc-500 dark:text-zinc-400 hover:border-[#0A66FF] hover:text-zinc-800 dark:text-zinc-200 transition">
              <Paperclip className="h-4 w-4" />
              <span>Click to attach logs, screenshots, or JSON payloads</span>
              <input
                type="file"
                multiple
                accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.json,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
            {files.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {files.map((file, idx) => (
                  <span
                    key={`${file.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[white/[0.08]] bg-[#F2F2F7] dark:bg-[#202227] px-2.5 py-1 text-xs text-zinc-700 dark:text-zinc-300"
                  >
                    <span className="truncate max-w-[160px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-zinc-500 dark:text-zinc-400 hover:text-red-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 border-t border-[white/[0.08]] pt-4">
          <button type="button" onClick={onClose} className="cloud-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={mutation.isPending} className="cloud-btn-primary">
            {mutation.isPending
              ? isEdit
                ? 'Saving...'
                : 'Creating...'
              : isEdit
              ? 'Save Changes'
              : 'Create Incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
