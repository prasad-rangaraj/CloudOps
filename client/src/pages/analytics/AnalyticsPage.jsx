import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Clock, Download, Percent, ShieldAlert } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useToast } from '../../context/ToastContext';
import { analyticsService } from '../../services/analyticsService';
import { incidentService } from '../../services/incidentService';
import { CardSkeleton, LoadingSkeleton } from '../../components/common/LoadingSkeleton';

const PRIORITY_COLORS = {
  critical: '#EE3170',
  high: '#F97316',
  medium: '#F59E0B',
  low: '#52525B',
};

const CATEGORY_COLORS = ['#0A66FF', '#EE3170', '#8B5CF6', '#22C55E', '#F59E0B', '#06B6D4', '#EC4899'];

export const AnalyticsPage = () => {
  const { isDark } = useTheme();
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const navigate = useNavigate();
  const toast = useToast();

  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', activeWorkspaceId],
    queryFn: () => analyticsService.getWorkspaceAnalytics(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId),
  });

  const handleExportCsv = async () => {
    try {
      const blob = await incidentService.exportCsv(activeWorkspaceId);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `cloudops-${activeWorkspace?.slug || 'workspace'}-report.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Report exported as CSV');
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={3} />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return <div className="cloud-card p-6 text-sm text-red-400">{error.message}</div>;
  }

  const ratioData = [
    { name: 'Open / Active', value: data?.openVsResolvedRatio?.open || 0, color: '#0A66FF' },
    { name: 'Resolved', value: data?.openVsResolvedRatio?.resolved || 0, color: '#10B981' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold cloud-text tracking-tight">Analytics & Reports</h1>
          <p className="text-xs cloud-text-muted mt-0.5">
            Data-driven insights calculated directly from {activeWorkspace?.name} incidents
          </p>
        </div>

        <button type="button" onClick={handleExportCsv} className="cloud-btn-secondary text-xs self-start">
          <Download className="h-4 w-4" />
          Export CSV Report
        </button>
      </div>

      {/* Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="cloud-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs cloud-text-muted">Average Resolution Time</p>
            <p className="mt-2 text-2xl font-bold cloud-text">
              {data?.kpis?.avgResolutionHours ?? 0} hrs
            </p>
          </div>
          <div className="rounded-lg bg-blue-500/15 p-2.5 text-blue-400">
            <Clock className="h-5 w-5" />
          </div>
        </div>

        <div className="cloud-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs cloud-text-muted">Resolution Rate</p>
            <p className="mt-2 text-2xl font-bold text-emerald-400">
              {data?.openVsResolvedRatio?.resolutionRate ?? 0}%
            </p>
          </div>
          <div className="rounded-lg bg-emerald-500/15 p-2.5 text-emerald-400">
            <Percent className="h-5 w-5" />
          </div>
        </div>

        <div className="cloud-card p-5 flex items-center justify-between">
          <div>
            <p className="text-xs cloud-text-muted">Active Critical Incidents</p>
            <p className="mt-2 text-2xl font-bold text-red-400">
              {data?.kpis?.criticalIncidents ?? 0}
            </p>
          </div>
          <div className="rounded-lg bg-red-500/15 p-2.5 text-red-400">
            <ShieldAlert className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Created vs Resolved Over Time + Open vs Resolved Ratio */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="cloud-card p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold cloud-text mb-1">
            Incidents Created vs Resolved Over Time
          </h2>
          <p className="text-xs cloud-text-muted mb-4">14-day operational trend</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.trend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#202227' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: isDark ? '#fff' : '#1d1d1f',
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#0A66FF"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#EE3170"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cloud-card p-5">
          <h2 className="text-sm font-semibold cloud-text mb-1">Open vs Resolved Ratio</h2>
          <p className="text-xs cloud-text-muted mb-4">Current workspace backlog split</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={ratioData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                >
                  {ratioData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#202227' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: isDark ? '#fff' : '#1d1d1f',
                  }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Priority, Category & Engineer Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="cloud-card p-5">
          <h2 className="text-sm font-semibold cloud-text mb-1">Incidents by Priority</h2>
          <p className="text-xs cloud-text-muted mb-4">Click a bar to filter incidents</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.byPriority || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#202227' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: isDark ? '#fff' : '#1d1d1f',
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
                      fill={PRIORITY_COLORS[entry.priority] || '#0A66FF'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cloud-card p-5">
          <h2 className="text-sm font-semibold cloud-text mb-1">Incidents by Category</h2>
          <p className="text-xs cloud-text-muted mb-4">Click a bar to filter by domain</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.byCategory || []}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#202227' : '#ffffff',
                    borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: isDark ? '#fff' : '#1d1d1f',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Incidents"
                  radius={[6, 6, 0, 0]}
                  cursor="pointer"
                  onClick={(entry) => {
                    if (entry?.category) navigate(`/incidents?category=${entry.category}`);
                  }}
                >
                  {(data?.byCategory || []).map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Engineer Workload */}
      <div className="cloud-card p-5">
        <h2 className="text-sm font-semibold cloud-text mb-1">Engineer Workload</h2>
        <p className="text-xs cloud-text-muted mb-4">
          Assigned incidents per workspace member by resolution status
        </p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.engineerWorkload || []}>
              <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'} />
              <XAxis dataKey="name" stroke="#64748B" fontSize={11} />
              <YAxis allowDecimals={false} stroke="#64748B" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#202227' : '#ffffff',
                  borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                  borderRadius: '14px',
                  fontSize: '12px',
                  color: isDark ? '#fff' : '#1d1d1f',
                }}
              />
              <Legend />
              <Bar dataKey="open" name="Open" stackId="a" fill="#64748B" />
              <Bar dataKey="inProgress" name="In Progress" stackId="a" fill="#0A66FF" />
              <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
