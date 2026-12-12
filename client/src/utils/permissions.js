export const isManagerRole = (role) => ['owner', 'admin'].includes(role);

export const canManageMembers = (role) => ['owner', 'admin'].includes(role);

export const canDeleteWorkspace = (role) => role === 'owner';

export const canAssignIncidents = (role) => ['owner', 'admin'].includes(role);

export const canDeleteIncidents = (role) => ['owner', 'admin'].includes(role);

export const canUpdateIncidentStatus = (role, incident, currentUserId) => {
  if (['owner', 'admin'].includes(role)) return true;
  if (role === 'engineer' && incident) {
    const assigneeId = incident.assigneeId?._id || incident.assigneeId;
    const reporterId = incident.reporterId?._id || incident.reporterId;
    return assigneeId === currentUserId || reporterId === currentUserId;
  }
  return false;
};

export const canCommentOnIncident = (role, workspaceSettings) => {
  if (role !== 'viewer') return true;
  return workspaceSettings?.allowViewersComment !== false;
};
