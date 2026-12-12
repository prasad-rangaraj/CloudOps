export const INCIDENT_CATEGORIES = [
  { value: 'backend', label: 'Backend/API' },
  { value: 'frontend', label: 'Frontend/UI' },
  { value: 'database', label: 'Database' },
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'deployment', label: 'Deployment' },
  { value: 'security', label: 'Security' },
  { value: 'network', label: 'Network' },
];

export const INCIDENT_ENVIRONMENTS = [
  { value: 'development', label: 'Development' },
  { value: 'testing', label: 'Testing' },
  { value: 'staging', label: 'Staging' },
  { value: 'production', label: 'Production' },
];

export const INCIDENT_PRIORITIES = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

export const INCIDENT_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'resolved', label: 'Resolved' },
];

export const WORKSPACE_ROLES = [
  { value: 'owner', label: 'Workspace Owner', description: 'Full workspace control, billing & deletion' },
  { value: 'admin', label: 'Admin', description: 'Manage incidents, assignments, priorities & members' },
  { value: 'engineer', label: 'Engineer', description: 'Investigate assigned incidents, update status & resolve' },
  { value: 'viewer', label: 'Reporter / Viewer', description: 'Report incidents, view permitted issues & comment' },
];

export const PRIORITY_STYLES = {
  critical: 'bg-[#EE3170]/12 text-[#D91B5C] dark:text-[#FF5C93] border-[#EE3170]/30',
  high: 'bg-orange-500/12 text-orange-600 dark:text-orange-300 border-orange-500/30',
  medium: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  low: 'bg-black/[0.05] dark:bg-white/[0.06] text-zinc-600 dark:text-zinc-300 border-black/[0.08] dark:border-white/[0.1]',
};

export const STATUS_STYLES = {
  open: 'bg-zinc-900 text-white border-zinc-900 dark:bg-white dark:text-zinc-900 dark:border-white font-semibold',
  in_progress: 'bg-[#0A66FF] text-white border-[#0A66FF]',
  resolved: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
};

export const ROLE_STYLES = {
  owner: 'bg-purple-500/12 text-purple-700 dark:text-purple-300 border-purple-500/30',
  admin: 'bg-[#0A66FF]/12 text-[#0A66FF] dark:text-blue-300 border-[#0A66FF]/30',
  engineer: 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300 border-cyan-500/30',
  viewer: 'bg-black/[0.05] dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 border-black/[0.08] dark:border-white/[0.1]',
};
