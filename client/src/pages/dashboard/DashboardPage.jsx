import { useNavigate, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Plus,
  UserCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useWorkspace } from '../../context/WorkspaceContext';
import { analyticsService } from '../../services/analyticsService';
import { PriorityBadge, StatusBadge } from '../../components/common/Badge';
import { CardSkeleton, LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { EmptyState } from '../../components/common/EmptyState';
import { Avatar } from '../../components/common/Avatar';
import { formatRelativeTime } from '../../utils/formatters';

const PRIORITY_COLORS = {
  critical: '#EF4444',
  high: '#F97316',
  medium: '#F59E0B',
  low: '#64748B',
};

export const DashboardPage = () => {
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const navigate = useNavigate();
  const outlet = useOutletContext();

  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', activeWorkspaceId],
    queryFn: () => analyticsService.getWorkspaceAnalytics(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={5} />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="cloud-card p-6 text-sm text-red-400">
        Failed to load dashboard analytics: {error.message}
      </div>
    );
  }

  const kpis = data?.kpis || {
    totalIncidents: 0,
    openIncidents: 0,
    inProgressIncidents: 0,
    resolvedIncidents: 0,
    criticalIncidents: 0,
  };

  const kpiCards = [
    {
      label: 'Total Incidents',
      value: kpis.totalIncidents,
      icon: Layers,
      accent: 'text-blue-400 bg-blue-500/10',
      onClick: () => navigate('/incidents'),
    },
    {
      label: 'Open Incidents',
      value: kpis.openIncidents,
      icon: AlertTriangle,
      accent: 'text-slate-300 bg-slate-500/15',
      onClick: () => navigate('/incidents?status=open'),
    },
    {
      label: 'In Progress',
      value: kpis.inProgressIncidents,
      icon: Clock,
      accent: 'text-blue-400 bg-blue-500/15',
      onClick: () => navigate('/incidents?status=in_progress'),
    },
    {
      label: 'Resolved',
      value: kpis.resolvedIncidents,
      icon: CheckCircle2,
      accent: 'text-emerald-400 bg-emerald-500/15',
      onClick: () => navigate('/incidents?status=resolved'),
    },
    {
      label: 'Critical Active',
      value: kpis.criticalIncidents,
      icon: AlertOctagon,
      accent: 'text-red-400 bg-red-500/15',
      onClick: () => navigate('/incidents?priority=critical'),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {activeWorkspace?.name} Overview
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time operational health, incident triage, and team activity
          </p>
        </div>
        <button
          type="button"
          onClick={() => outlet?.openCreateIncident?.()}
          className="cloud-btn-primary self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          New Incident
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="cloud-card p-4 text-left hover:border-[#2563EB]/60 transition group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400 group-hover:text-slate-300">
                  {card.label}
                </span>
                <span className={`rounded-lg p-2 ${card.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold text-white tabular-nums">{card.value}</p>
            </button>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="cloud-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Incident Creation & Resolution Trend</h2>
              <p className="text-xs text-slate-400">Last 14 days across workspace</p>
            </div>
            <span className="text-xs text-slate-400">
              Avg resolution: <strong className="text-slate-200">{kpis.avgResolutionHours}h</strong>
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trend || []}>
                <defs>
                  <linearGradient id="createdGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2A44" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#1F2A44',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#2563EB"
                  fill="url(#createdGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#10B981"
                  fill="url(#resolvedGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cloud-card p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-white">Incidents by Priority</h2>
            <p className="text-xs text-slate-400">Click a bar to filter incidents</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.byPriority || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1F2A44" />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#1F2A44',
                    borderRadius: '0.5rem',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Incidents"
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (entry?.priority) navigate(`/incidents?priority=${entry.priority}`);
                  }}
                >
                  {(data?.byPriority || []).map((entry) => (
                    <Cell
                      key={entry.priority}
                      fill={PRIORITY_COLORS[entry.priority] || '#2563EB'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Critical Alerts & My Assigned */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="cloud-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-red-400" />
              <h2 className="text-sm font-semibold text-white">Critical Incident Alerts</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/incidents?priority=critical')}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              View all
            </button>
          </div>
          {data?.criticalAlerts?.length ? (
            <div className="space-y-2.5">
              {data.criticalAlerts.map((inc) => (
                <div
                  key={inc._id}
                  onClick={() => navigate(`/incidents/${inc._id}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-red-500/25 bg-red-500/5 px-3.5 py-2.5 hover:bg-red-500/10 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-red-400">
                        {inc.incidentNumber}
                      </span>
                      <span className="truncate text-sm font-medium text-slate-100">{inc.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Assignee: {inc.assigneeId?.name || 'Unassigned'} · {formatRelativeTime(inc.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={inc.status} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle2}
              title="No active critical alerts"
              description="All critical incidents are resolved or none have been reported."
            />
          )}
        </div>

        <div className="cloud-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-[#2563EB]" />
              <h2 className="text-sm font-semibold text-white">My Assigned Incidents</h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/incidents?assigneeId=me')}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              View all
            </button>
          </div>
          {data?.myAssignedIncidents?.length ? (
            <div className="space-y-2.5">
              {data.myAssignedIncidents.map((inc) => (
                <div
                  key={inc._id}
                  onClick={() => navigate(`/incidents/${inc._id}`)}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#1F2A44] bg-[#111827] px-3.5 py-2.5 hover:border-[#2563EB]/60 transition"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-blue-400">{inc.incidentNumber}</span>
                      <span className="truncate text-sm font-medium text-slate-100">{inc.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Reported by {inc.reporterId?.name} · {formatRelativeTime(inc.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <PriorityBadge priority={inc.priority} />
                    <StatusBadge status={inc.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={UserCheck}
              title="No open assignments"
              description="Incidents assigned to you will appear here."
            />
          )}
        </div>
      </div>

      {/* Recent Incidents & Team Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="cloud-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Recent Incidents</h2>
            <button
              type="button"
              onClick={() => navigate('/incidents')}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              All incidents →
            </button>
          </div>
          {data?.recentIncidents?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1F2A44] text-slate-400">
                  <tr>
                    <th className="pb-2.5 font-medium">ID</th>
                    <th className="pb-2.5 font-medium">Title</th>
                    <th className="pb-2.5 font-medium">Priority</th>
                    <th className="pb-2.5 font-medium">Status</th>
                    <th className="pb-2.5 font-medium">Assignee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2A44]">
                  {data.recentIncidents.map((inc) => (
                    <tr
                      key={inc._id}
                      onClick={() => navigate(`/incidents/${inc._id}`)}
                      className="cursor-pointer hover:bg-[#1E293B]/40 transition"
                    >
                      <td className="py-3 pr-3 font-mono text-blue-400 whitespace-nowrap">
                        {inc.incidentNumber}
                      </td>
                      <td className="py-3 pr-3 text-slate-200 font-medium max-w-[240px] truncate">
                        {inc.title}
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <PriorityBadge priority={inc.priority} />
                      </td>
                      <td className="py-3 pr-3 whitespace-nowrap">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="py-3 text-slate-300 whitespace-nowrap">
                        {inc.assigneeId?.name || <span className="text-slate-500">Unassigned</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={AlertTriangle}
              title="No incidents yet"
              description="Create your first incident to start tracking issues in this workspace."
            />
          )}
        </div>

        <div className="cloud-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="h-4 w-4 text-[#2563EB]" />
            <h2 className="text-sm font-semibold text-white">Team Activity</h2>
          </div>
          {data?.recentActivities?.length ? (
            <div className="space-y-3.5 max-h-80 overflow-y-auto pr-1">
              {data.recentActivities.map((act) => (
                <div key={act._id} className="flex items-start gap-2.5 text-xs">
                  <Avatar name={act.actorId?.name || 'User'} size="xs" className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className="text-slate-200 leading-snug">
                      <span className="font-semibold">{act.actorId?.name}</span>{' '}
                      <span className="text-slate-400">{act.description}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {formatRelativeTime(act.createdAt)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No activity recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
