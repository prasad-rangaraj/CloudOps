import { useMemo, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  Layers,
  Plus,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { analyticsService } from '../../services/analyticsService';
import { StatusBadge } from '../../components/common/Badge';
import { CardSkeleton, LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { Avatar } from '../../components/common/Avatar';
import { formatRelativeTime } from '../../utils/formatters';

export const DashboardPage = () => {
  const { user } = useAuth();
  const { activeWorkspace, activeWorkspaceId } = useWorkspace();
  const navigate = useNavigate();
  const outlet = useOutletContext();

  const [trendRange, setTrendRange] = useState('14d');
  const [activeFilter, setActiveFilter] = useState('all');

  const { data, isLoading, error } = useQuery({
    queryKey: ['analytics', activeWorkspaceId],
    queryFn: () => analyticsService.getWorkspaceAnalytics(activeWorkspaceId),
    enabled: Boolean(activeWorkspaceId),
  });

  const firstName = useMemo(
    () => (user?.name ? user.name.trim().split(/\s+/)[0] : 'Engineer'),
    [user?.name]
  );

  const kpis = useMemo(
    () =>
      data?.kpis || {
        totalIncidents: 0,
        openIncidents: 0,
        inProgressIncidents: 0,
        resolvedIncidents: 0,
        criticalIncidents: 0,
        avgResolutionHours: 0,
      },
    [data?.kpis]
  );

  const total = Math.max(kpis.totalIncidents, 1);
  const openPct = Math.round((kpis.openIncidents / total) * 100);
  const inProgressPct = Math.round((kpis.inProgressIncidents / total) * 100);
  const resolvedPct = Math.round((kpis.resolvedIncidents / total) * 100);
  const criticalPct = Math.round((kpis.criticalIncidents / total) * 100);

  const trendData = useMemo(() => {
    const raw = data?.trend || [];
    if (trendRange === '7d') return raw.slice(-7);
    return raw;
  }, [data?.trend, trendRange]);

  const displayedIncidents = useMemo(() => {
    const recent = data?.recentIncidents || [];
    if (activeFilter === 'critical') {
      return recent.filter((i) => i.priority === 'critical');
    }
    if (activeFilter === 'mine') {
      return data?.myAssignedIncidents || [];
    }
    return recent;
  }, [data?.recentIncidents, data?.myAssignedIncidents, activeFilter]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <CardSkeleton count={4} />
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return <div className="cloud-card p-6 text-sm text-[#EE3170]">{error.message}</div>;
  }

  return (
    <div className="space-y-5">
      {/* Hero Greeting + Segmented Progress Strip + Top Oversized Metrics */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-2">
        <div className="space-y-4 flex-1 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight cloud-text">
            Welcome in, <span className="cloud-text-muted">{firstName}</span>
          </h1>

          {/* Segmented Apple Status Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <p className="text-[11px] cloud-text-muted mb-1.5 px-1">Open queue</p>
              <button
                type="button"
                onClick={() => navigate('/incidents?status=open')}
                className="w-full rounded-full bg-[#EE3170] px-3.5 py-2 text-left text-xs font-semibold text-white hover:brightness-110 transition tabular-nums shadow-sm"
              >
                {openPct}%
              </button>
            </div>

            <div>
              <p className="text-[11px] cloud-text-muted mb-1.5 px-1">In progress</p>
              <button
                type="button"
                onClick={() => navigate('/incidents?status=in_progress')}
                style={{
                  backgroundColor: 'var(--apple-contrast-bg)',
                  color: 'var(--apple-contrast-text)',
                }}
                className="w-full rounded-full px-3.5 py-2 text-left text-xs font-semibold hover:opacity-90 transition tabular-nums shadow-sm"
              >
                {inProgressPct}%
              </button>
            </div>

            <div>
              <p className="text-[11px] cloud-text-muted mb-1.5 px-1">Resolved rate</p>
              <button
                type="button"
                onClick={() => navigate('/incidents?status=resolved')}
                style={{
                  backgroundColor: 'var(--apple-pill-track)',
                  color: 'var(--apple-text)',
                  border: '1px solid var(--apple-border)',
                }}
                className="w-full rounded-full px-3.5 py-2 text-left text-xs font-semibold hover:opacity-85 transition tabular-nums"
              >
                {resolvedPct}%
              </button>
            </div>

            <div>
              <p className="text-[11px] cloud-text-muted mb-1.5 px-1">Critical active</p>
              <button
                type="button"
                onClick={() => navigate('/incidents?priority=critical')}
                style={{ border: '1px solid var(--apple-border)' }}
                className="w-full rounded-full apple-striped px-3.5 py-2 text-left text-xs font-semibold cloud-text hover:opacity-85 transition tabular-nums"
              >
                {criticalPct}%
              </button>
            </div>
          </div>
        </div>

        {/* Top-right 3 Hero Numbers */}
        <div className="flex flex-wrap items-center gap-6 sm:gap-9">
          <button
            type="button"
            onClick={() => navigate('/incidents?priority=critical')}
            className="text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#EE3170]/15 text-[#EE3170]">
                <AlertCircle className="h-3.5 w-3.5" />
              </span>
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight cloud-text tabular-nums group-hover:text-[#EE3170] transition">
                {kpis.criticalIncidents}
              </span>
            </div>
            <p className="mt-1 text-xs cloud-text-muted">Critical issues</p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/analytics')}
            className="text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                <Clock className="h-3.5 w-3.5" />
              </span>
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight cloud-text tabular-nums group-hover:text-emerald-500 transition">
                {kpis.avgResolutionHours}h
              </span>
            </div>
            <p className="mt-1 text-xs cloud-text-muted">Avg resolution</p>
          </button>

          <button
            type="button"
            onClick={() => navigate('/incidents')}
            className="text-left group"
          >
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0A66FF]/15 text-[#0A66FF]">
                <Layers className="h-3.5 w-3.5" />
              </span>
              <span className="text-3xl sm:text-4xl font-semibold tracking-tight cloud-text tabular-nums group-hover:text-[#0A66FF] transition">
                {kpis.totalIncidents}
              </span>
            </div>
            <p className="mt-1 text-xs cloud-text-muted">Total incidents</p>
          </button>
        </div>
      </div>

      {/* Middle Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Summary Card */}
        <div className="cloud-card p-5 lg:col-span-3 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-base font-medium cloud-text mb-4">Summary</h2>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => navigate('/incidents?status=open')}
                className="flex w-full items-center justify-between rounded-2xl cloud-surface px-4 py-3"
              >
                <span className="flex items-center gap-2.5 text-sm cloud-text">
                  <span className="h-2 w-2 rounded-full bg-[#0A66FF]" />
                  Triage / Open
                </span>
                <span
                  style={{ backgroundColor: 'var(--apple-badge-bg)' }}
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold cloud-text tabular-nums shadow-sm"
                >
                  {kpis.openIncidents}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/incidents?status=in_progress')}
                className="flex w-full items-center justify-between rounded-2xl cloud-surface px-4 py-3"
              >
                <span className="flex items-center gap-2.5 text-sm cloud-text">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Investigating
                </span>
                <span
                  style={{ backgroundColor: 'var(--apple-badge-bg)' }}
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold cloud-text tabular-nums shadow-sm"
                >
                  {kpis.inProgressIncidents}
                </span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/incidents?status=resolved')}
                className="flex w-full items-center justify-between rounded-2xl cloud-surface px-4 py-3"
              >
                <span className="flex items-center gap-2.5 text-sm cloud-text">
                  <span className="h-2 w-2 rounded-full bg-[#EE3170]" />
                  Resolved
                </span>
                <span
                  style={{ backgroundColor: 'var(--apple-badge-bg)' }}
                  className="rounded-full px-2.5 py-0.5 text-xs font-semibold cloud-text tabular-nums shadow-sm"
                >
                  {kpis.resolvedIncidents}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 pt-2 text-[11px] cloud-text-muted leading-relaxed">
            <TrendingUp className="h-4 w-4 cloud-text shrink-0 mt-0.5" />
            <span>
              <strong className="cloud-text">{activeWorkspace?.name}</strong> maintains a{' '}
              <strong className="cloud-text">{resolvedPct}%</strong> resolution rate across all
              tracked issues.
            </span>
          </div>
        </div>

        {/* Incident Frequency Spline Chart */}
        <div className="cloud-card p-5 lg:col-span-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-medium cloud-text">Incident frequency</h2>
              <p className="text-[11px] cloud-text-muted">
                Created (<span className="text-[#0A66FF]">Blue</span>) vs Resolved (
                <span className="text-[#EE3170]">Pink</span>)
              </p>
            </div>

            <div
              style={{
                backgroundColor: 'var(--apple-surface)',
                border: '1px solid var(--apple-border)',
              }}
              className="inline-flex items-center rounded-full p-1"
            >
              {[
                { key: '14d', label: '14 days' },
                { key: '7d', label: '7 days' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={trendRange === tab.key}
                  onClick={() => setTrendRange(tab.key)}
                  style={
                    trendRange === tab.key
                      ? { backgroundColor: 'var(--apple-pill-active)', color: 'var(--apple-text)' }
                      : { color: 'var(--apple-text-muted)' }
                  }
                  className={`rounded-full px-3 py-1 text-[11px] font-medium transition ${
                    trendRange === tab.key ? 'shadow-sm' : ''
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div
            className="h-56 w-full"
            role="img"
            aria-label={`Incident frequency chart for the last ${trendRange === '7d' ? '7' : '14'} days`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="var(--apple-grid)" vertical={false} />
                <XAxis
                  dataKey="label"
                  stroke="var(--apple-text-subtle)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="var(--apple-text-subtle)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--apple-card)',
                    border: '1px solid var(--apple-border)',
                    borderRadius: '14px',
                    fontSize: '12px',
                    color: 'var(--apple-text)',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="created"
                  name="Created"
                  stroke="#0A66FF"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#fff', stroke: '#0A66FF', strokeWidth: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="resolved"
                  name="Resolved"
                  stroke="#EE3170"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5, fill: '#fff', stroke: '#EE3170', strokeWidth: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Vibrant Apple Electric Blue Spotlight Card */}
        <div className="rounded-[22px] bg-gradient-to-br from-[#1472FF] to-[#0052D4] p-5 lg:col-span-3 flex flex-col justify-between text-white shadow-[0_12px_35px_rgba(10,102,255,0.3)] overflow-hidden">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-medium tracking-tight">Critical Focus</h2>
              <button
                type="button"
                onClick={() => navigate('/incidents?priority=critical')}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition"
                aria-label="View critical incidents"
              >
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-xs text-blue-100/90 leading-relaxed">
              Workspace isolation keeps every incident, assignment, and resolution scoped cleanly to
              your team.
            </p>
          </div>

          <div className="mt-5 space-y-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('/incidents?priority=critical')}
              className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3 text-zinc-900 shadow-lg -rotate-2 hover:rotate-0 transition-transform"
            >
              <span className="text-sm font-medium">Critical Priority</span>
              <span className="flex h-7 min-w-[28px] items-center justify-center rounded-full bg-[#17181C] px-2 text-xs font-semibold text-white tabular-nums">
                {kpis.criticalIncidents}
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/incidents?assigneeId=me')}
              className="flex w-full items-center justify-between rounded-2xl bg-white/95 px-4 py-3 text-zinc-900 shadow-lg rotate-1 hover:rotate-0 transition-transform"
            >
              <span className="text-sm font-medium">My Assigned</span>
              <span className="flex h-7 min-w-[28px] items-center justify-center rounded-full bg-[#17181C] px-2 text-xs font-semibold text-white tabular-nums">
                {data?.myAssignedIncidents?.length || 0}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Active Incidents */}
        <div className="cloud-card p-5 lg:col-span-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-medium cloud-text">Active incidents</h2>
            <div className="flex items-center gap-1.5">
              {[
                { key: 'all', label: 'All' },
                { key: 'critical', label: 'Critical' },
                { key: 'mine', label: 'Mine' },
              ].map((pill) => (
                <button
                  key={pill.key}
                  type="button"
                  aria-pressed={activeFilter === pill.key}
                  onClick={() => setActiveFilter(pill.key)}
                  style={
                    activeFilter === pill.key
                      ? {
                          backgroundColor: 'var(--apple-contrast-bg)',
                          color: 'var(--apple-contrast-text)',
                        }
                      : {
                          backgroundColor: 'var(--apple-surface)',
                          color: 'var(--apple-text-muted)',
                        }
                  }
                  className="rounded-full px-3 py-1 text-xs font-medium transition"
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {displayedIncidents.length === 0 ? (
            <div className="rounded-2xl cloud-surface p-6 text-center text-xs cloud-text-muted">
              No incidents match this quick filter.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {displayedIncidents.slice(0, 4).map((inc) => (
                <div
                  key={inc._id}
                  onClick={() => navigate(`/incidents/${inc._id}`)}
                  className="cursor-pointer rounded-2xl cloud-surface p-4 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <StatusBadge status={inc.status} />
                    <div className="text-right">
                      <p className="font-mono text-xs font-semibold cloud-text">
                        {inc.incidentNumber}
                      </p>
                      <p className="text-[11px] cloud-text-subtle">
                        {formatRelativeTime(inc.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div>
                    <Link
                      to={`/incidents/${inc._id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="line-clamp-2 text-sm font-medium cloud-text leading-snug hover:text-[#0A66FF] transition"
                    >
                      {inc.title}
                    </Link>
                    <p className="mt-1.5 text-[11px] cloud-text-muted capitalize">
                      {inc.priority} · {inc.assigneeId?.name || 'Unassigned'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Statistics Overlapping Proportional Bubbles */}
        <div className="cloud-card p-5 lg:col-span-3 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-medium cloud-text">Statistics</h2>
            <button
              type="button"
              onClick={() => navigate('/analytics')}
              className="cloud-icon-btn h-8 w-8"
              aria-label="Open analytics"
            >
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>

          <div className="relative my-4 flex h-44 items-center justify-center">
            <div className="relative h-40 w-52">
              <div className="absolute left-2 top-3 flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#EE3170] text-white shadow-xl">
                <span className="text-xl font-semibold tabular-nums">{openPct}%</span>
                <span className="text-[10px] opacity-90">Open</span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--apple-pill-track)',
                  border: '1px solid var(--apple-border)',
                  color: 'var(--apple-text)',
                }}
                className="absolute right-3 top-0 flex h-20 w-20 flex-col items-center justify-center rounded-full shadow-lg"
              >
                <span className="text-sm font-semibold tabular-nums">{inProgressPct}%</span>
                <span className="text-[10px] cloud-text-muted">Fixing</span>
              </div>
              <div
                style={{
                  backgroundColor: 'var(--apple-contrast-bg)',
                  color: 'var(--apple-contrast-text)',
                }}
                className="absolute bottom-0 right-1 flex h-24 w-24 flex-col items-center justify-center rounded-full shadow-xl"
              >
                <span className="text-lg font-semibold tabular-nums">{resolvedPct}%</span>
                <span className="text-[10px] opacity-75">Resolved</span>
              </div>
            </div>
          </div>

          <p className="text-[11px] cloud-text-muted">
            Live workspace distribution across {kpis.totalIncidents} total incidents.
          </p>
        </div>

        {/* Quick Actions & Live Team Feed */}
        <div className="cloud-card p-5 lg:col-span-3 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs cloud-text-muted">Hi, {firstName}</p>
            <h2 className="text-lg font-medium cloud-text mt-0.5">How can I help you?</h2>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => outlet?.openCreateIncident?.()}
              className="rounded-2xl cloud-surface p-3.5 text-left"
            >
              <Plus className="h-4 w-4 text-[#0A66FF] mb-2" />
              <p className="text-xs font-medium cloud-text">Report Issue</p>
            </button>

            <button
              type="button"
              onClick={() => navigate('/team')}
              className="rounded-2xl cloud-surface p-3.5 text-left"
            >
              <Users className="h-4 w-4 text-[#EE3170] mb-2" />
              <p className="text-xs font-medium cloud-text">Invite Team</p>
            </button>
          </div>

          <div className="border-t cloud-border pt-3 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-medium cloud-text-muted">
              <Sparkles className="h-3.5 w-3.5 text-[#0A66FF]" />
              <span>Latest activity</span>
            </div>
            {(data?.recentActivities || []).slice(0, 2).map((act) => (
              <div key={act._id} className="flex items-center gap-2 text-[11px]">
                <Avatar name={act.actorId?.name || 'U'} size="xs" />
                <p className="truncate cloud-text-muted">
                  <strong className="cloud-text">{act.actorId?.name}</strong> {act.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
