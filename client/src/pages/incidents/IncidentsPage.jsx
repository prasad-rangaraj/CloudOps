import { useState, useEffect } from 'react';
import { useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Download,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { useDebounce } from '../../hooks/useDebounce';
import { incidentService } from '../../services/incidentService';
import { workspaceService } from '../../services/workspaceService';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { Pagination } from '../../components/common/Pagination';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { CreateIncidentModal } from '../../components/incidents/CreateIncidentModal';
import {
  INCIDENT_CATEGORIES,
  INCIDENT_ENVIRONMENTS,
  INCIDENT_PRIORITIES,
  INCIDENT_STATUSES,
} from '../../utils/constants';
import { formatDateTime } from '../../utils/formatters';
import { canDeleteIncidents, isManagerRole } from '../../utils/permissions';

export const IncidentsPage = () => {
  const { activeWorkspaceId, activeRole } = useWorkspace();
  const navigate = useNavigate();
  const outlet = useOutletContext();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [priority, setPriority] = useState(searchParams.get('priority') || 'all');
  const [category, setCategory] = useState(searchParams.get('category') || 'all');
  const [environment, setEnvironment] = useState(searchParams.get('environment') || 'all');
  const [assigneeId, setAssigneeId] = useState(searchParams.get('assigneeId') || 'all');
  const [sortBy, setSortBy] = useState(searchParams.get('sortBy') || 'createdAt');
  const [sortOrder, setSortOrder] = useState(searchParams.get('sortOrder') || 'desc');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [editingIncident, setEditingIncident] = useState(null);

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    setStatus(searchParams.get('status') || 'all');
    setPriority(searchParams.get('priority') || 'all');
    setCategory(searchParams.get('category') || 'all');
    setEnvironment(searchParams.get('environment') || 'all');
    setAssigneeId(searchParams.get('assigneeId') || 'all');
    if (searchParams.get('search') !== null) {
      setSearch(searchParams.get('search') || '');
    }
  }, [searchParams]);

  const updateFilterParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    next.set('page', '1');
    setSearchParams(next);
    setPage(1);
  };

  const { data: members = [] } = useQuery({
    queryKey: ['members', activeWorkspaceId],
    queryFn: () => workspaceService.listMembers(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId),
  });

  const { data, isLoading } = useQuery({
    queryKey: [
      'incidents',
      activeWorkspaceId,
      { status, priority, category, environment, assigneeId, search: debouncedSearch, sortBy, sortOrder, page },
    ],
    queryFn: () =>
      incidentService.listIncidents(activeWorkspaceId, {
        status,
        priority,
        category,
        environment,
        assigneeId,
        search: debouncedSearch,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      }),
    enabled: Boolean(activeWorkspaceId),
  });

  const deleteMutation = useMutation({
    mutationFn: incidentService.deleteIncident,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.success('Incident deleted');
    },
    onError: (err) => toast.error(err.message),
  });

  const handleExportCsv = async () => {
    try {
      const blob = await incidentService.exportCsv(activeWorkspaceId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'cloudops-incidents.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Incidents exported to CSV');
    } catch (err) {
      toast.error(err.message || 'Export failed');
    }
  };

  const incidents = data?.incidents || [];
  const pagination = data?.pagination || { total: 0, page: 1, limit: 10, totalPages: 1 };
  const canEdit = isManagerRole(activeRole);
  const canDelete = canDeleteIncidents(activeRole);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold cloud-text tracking-tight">Incidents</h1>
          <p className="text-xs cloud-text-muted mt-0.5">
            Track, triage, assign, and resolve technical issues across your workspace
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button type="button" onClick={handleExportCsv} className="cloud-btn-secondary text-xs">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => outlet?.openCreateIncident?.()}
            className="cloud-btn-primary text-xs sm:text-sm"
          >
            <Plus className="h-4 w-4" />
            New Incident
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="cloud-card p-4 flex flex-col xl:flex-row xl:items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 cloud-text-subtle" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search INC-0001, title, description..."
            className="cloud-input pl-10"
          />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 shrink-0">
          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              updateFilterParam('status', e.target.value);
            }}
            className="cloud-input"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            {INCIDENT_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              updateFilterParam('priority', e.target.value);
            }}
            className="cloud-input"
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            {INCIDENT_PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              updateFilterParam('category', e.target.value);
            }}
            className="cloud-input"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {INCIDENT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={environment}
            onChange={(e) => {
              setEnvironment(e.target.value);
              updateFilterParam('environment', e.target.value);
            }}
            className="cloud-input"
            aria-label="Filter by environment"
          >
            <option value="all">All Envs</option>
            {INCIDENT_ENVIRONMENTS.map((env) => (
              <option key={env.value} value={env.value}>
                {env.label}
              </option>
            ))}
          </select>

          <select
            value={assigneeId}
            onChange={(e) => {
              setAssigneeId(e.target.value);
              updateFilterParam('assigneeId', e.target.value);
            }}
            className="cloud-input"
            aria-label="Filter by assignee"
          >
            <option value="all">All Assignees</option>
            <option value="me">Assigned to Me</option>
            <option value="unassigned">Unassigned</option>
            {members.map((m) => (
              <option key={m.user._id} value={m.user._id}>
                {m.user.name}
              </option>
            ))}
          </select>

          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, order] = e.target.value.split(':');
              setSortBy(field);
              setSortOrder(order);
              setPage(1);
            }}
            className="cloud-input"
            aria-label="Sort incidents"
          >
            <option value="createdAt:desc">Newest</option>
            <option value="createdAt:asc">Oldest</option>
            <option value="priority:desc">Highest Priority</option>
            <option value="priority:asc">Lowest Priority</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="cloud-card overflow-hidden">
        {isLoading ? (
          <div className="p-5">
            <LoadingSkeleton rows={6} />
          </div>
        ) : incidents.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={AlertTriangle}
              title="No matching incidents found"
              description="Try clearing your filters or create a new incident."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setStatus('all');
                    setPriority('all');
                    setCategory('all');
                    setEnvironment('all');
                    setAssigneeId('all');
                    setSearchParams({});
                  }}
                  className="cloud-btn-secondary text-xs"
                >
                  Reset Filters
                </button>
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b cloud-border cloud-surface cloud-text-muted">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Title</th>
                    <th className="px-4 py-3 font-medium">Priority</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Assignee</th>
                    <th className="px-4 py-3 font-medium">Reporter</th>
                    <th className="px-4 py-3 font-medium">Created</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y cloud-divide">
                  {incidents.map((inc) => (
                    <tr
                      key={inc._id}
                      onClick={() => navigate(`/incidents/${inc._id}`)}
                      className="cursor-pointer cloud-row-hover transition"
                    >
                      <td className="px-4 py-3.5 font-mono font-semibold text-blue-400 whitespace-nowrap">
                        {inc.incidentNumber}
                      </td>
                      <td className="px-4 py-3.5 max-w-[260px]">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-medium cloud-text">{inc.title}</p>
                          {inc.dueDate &&
                            inc.status !== 'resolved' &&
                            new Date(inc.dueDate) < new Date() && (
                              <span className="shrink-0 rounded-full bg-[#EE3170]/15 px-2 py-0.5 text-[10px] font-semibold text-[#EE3170]">
                                Overdue
                              </span>
                            )}
                        </div>
                        <p className="text-[11px] cloud-text-subtle capitalize">
                          {inc.category} · {inc.environment}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <PriorityBadge priority={inc.priority} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap cloud-text-muted">
                        {inc.assigneeId?.name || <span className="cloud-text-subtle">Unassigned</span>}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap cloud-text-muted">
                        {inc.reporterId?.name || '—'}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap cloud-text-muted">
                        {formatDateTime(inc.createdAt)}
                      </td>
                      <td
                        className="px-4 py-3.5 whitespace-nowrap text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/incidents/${inc._id}`)}
                            className="rounded-md p-1.5 cloud-text-muted cloud-row-hover hover:text-[#0A66FF]"
                            title="View incident"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => setEditingIncident(inc)}
                              className="rounded-md p-1.5 cloud-text-muted cloud-row-hover hover:text-blue-400"
                              title="Edit incident"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete ${inc.incidentNumber}?`)) {
                                  deleteMutation.mutate(inc._id);
                                }
                              }}
                              className="rounded-md p-1.5 cloud-text-muted hover:bg-red-500/10 hover:text-red-400"
                              title="Delete incident"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </>
        )}
      </div>

      <CreateIncidentModal
        isOpen={Boolean(editingIncident)}
        onClose={() => setEditingIncident(null)}
        initialData={editingIncident}
      />
    </div>
  );
};
