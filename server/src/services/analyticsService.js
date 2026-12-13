import Activity from '../models/Activity.js';
import Incident from '../models/Incident.js';
import Membership from '../models/Membership.js';
import { buildIncidentVisibilityFilter } from '../utils/incidentPolicy.js';

export const getWorkspaceAnalytics = async ({ workspace, membership, userId }) => {
  const visibilityFilter = buildIncidentVisibilityFilter({ workspace, membership, userId });

  const [incidents, memberships, recentActivities] = await Promise.all([
    Incident.find(visibilityFilter)
      .populate('assigneeId', 'name email avatar')
      .populate('reporterId', 'name email avatar')
      .sort({ createdAt: -1 }),
    Membership.find({ workspaceId: workspace._id }).populate('userId', 'name email avatar'),
    Activity.find({ workspaceId: workspace._id })
      .populate('actorId', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(15),
  ]);

  const totalIncidents = incidents.length;
  const openIncidents = incidents.filter((i) => i.status === 'open').length;
  const inProgressIncidents = incidents.filter((i) => i.status === 'in_progress').length;
  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved').length;
  const criticalIncidents = incidents.filter(
    (i) => i.priority === 'critical' && i.status !== 'resolved'
  ).length;

  // Priority breakdown
  const priorityMap = { critical: 0, high: 0, medium: 0, low: 0 };
  const categoryMap = {};
  const statusMap = { open: openIncidents, in_progress: inProgressIncidents, resolved: resolvedIncidents };

  let totalResolutionHours = 0;
  let resolvedWithDuration = 0;

  for (const inc of incidents) {
    priorityMap[inc.priority] = (priorityMap[inc.priority] || 0) + 1;
    categoryMap[inc.category] = (categoryMap[inc.category] || 0) + 1;

    if (inc.status === 'resolved' && inc.resolvedAt && inc.createdAt) {
      const hours = (new Date(inc.resolvedAt) - new Date(inc.createdAt)) / (1000 * 60 * 60);
      if (hours >= 0) {
        totalResolutionHours += hours;
        resolvedWithDuration += 1;
      }
    }
  }

  const avgResolutionHours =
    resolvedWithDuration > 0 ? Number((totalResolutionHours / resolvedWithDuration).toFixed(1)) : 0;

  const byPriority = Object.entries(priorityMap).map(([priority, count]) => ({
    priority,
    label: priority.charAt(0).toUpperCase() + priority.slice(1),
    count,
  }));

  const byCategory = Object.entries(categoryMap).map(([category, count]) => ({
    category,
    label: category.charAt(0).toUpperCase() + category.slice(1),
    count,
  }));

  // 14-day created vs resolved trend
  const days = 14;
  const trendMap = new Map();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    trendMap.set(key, {
      date: key,
      label: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      created: 0,
      resolved: 0,
    });
  }

  for (const inc of incidents) {
    const createdKey = new Date(inc.createdAt).toISOString().slice(0, 10);
    if (trendMap.has(createdKey)) {
      trendMap.get(createdKey).created += 1;
    }
    if (inc.resolvedAt) {
      const resolvedKey = new Date(inc.resolvedAt).toISOString().slice(0, 10);
      if (trendMap.has(resolvedKey)) {
        trendMap.get(resolvedKey).resolved += 1;
      }
    }
  }

  // Engineer workload
  const workloadMap = new Map();
  for (const m of memberships) {
    if (!m.userId) continue;
    workloadMap.set(m.userId._id.toString(), {
      userId: m.userId._id.toString(),
      name: m.userId.name,
      role: m.role,
      open: 0,
      inProgress: 0,
      resolved: 0,
      total: 0,
    });
  }

  for (const inc of incidents) {
    if (!inc.assigneeId) continue;
    const uid = inc.assigneeId._id.toString();
    if (!workloadMap.has(uid)) continue;
    const entry = workloadMap.get(uid);
    entry.total += 1;
    if (inc.status === 'open') entry.open += 1;
    else if (inc.status === 'in_progress') entry.inProgress += 1;
    else if (inc.status === 'resolved') entry.resolved += 1;
  }

  const engineerWorkload = Array.from(workloadMap.values()).filter(
    (w) => w.total > 0 || ['owner', 'admin', 'engineer'].includes(w.role)
  );

  const openVsResolvedRatio = {
    open: openIncidents + inProgressIncidents,
    resolved: resolvedIncidents,
    resolutionRate:
      totalIncidents > 0 ? Math.round((resolvedIncidents / totalIncidents) * 100) : 0,
  };

  return {
    kpis: {
      totalIncidents,
      openIncidents,
      inProgressIncidents,
      resolvedIncidents,
      criticalIncidents,
      avgResolutionHours,
    },
    byPriority,
    byCategory,
    byStatus: statusMap,
    trend: Array.from(trendMap.values()),
    engineerWorkload,
    openVsResolvedRatio,
    recentIncidents: incidents.slice(0, 6),
    criticalAlerts: incidents
      .filter((i) => i.priority === 'critical' && i.status !== 'resolved')
      .slice(0, 5),
    myAssignedIncidents: incidents
      .filter((i) => i.assigneeId && i.assigneeId._id.toString() === userId.toString() && i.status !== 'resolved')
      .slice(0, 5),
    recentActivities,
  };
};
