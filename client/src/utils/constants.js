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
  critical: 'bg-[#EE3170]/15 text-[#EE3170] border-[#EE3170]/30',
  high: 'bg-orange-500/15 text-orange-500 border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-600 border-amber-500/30',
  low: 'cloud-surface',
};

export const STATUS_STYLES = {
  open: 'bg-[#0A66FF]/12 text-[#0A66FF] border-[#0A66FF]/30 font-semibold',
  in_progress: 'bg-[#0A66FF] text-white border-[#0A66FF]',
  resolved: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30',
};

export const ROLE_STYLES = {
  owner: 'bg-purple-500/15 text-purple-600 border-purple-500/30',
  admin: 'bg-[#0A66FF]/15 text-[#0A66FF] border-[#0A66FF]/30',
  engineer: 'bg-cyan-500/15 text-cyan-600 border-cyan-500/30',
  viewer: 'cloud-surface',
};
