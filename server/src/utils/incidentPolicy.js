/**
 * Single source of truth for workspace-level incident visibility across
 * both request authorization middleware and MongoDB query filters.
 */
export const canViewIncident = ({ role, userId, incident, workspace }) => {
  const uid = userId.toString();
  const isReporter = incident.reporterId.toString() === uid;
  const isAssignee = Boolean(incident.assigneeId && incident.assigneeId.toString() === uid);

  if (role === 'engineer' && workspace.settings?.allowEngineersViewAll === false) {
    return isReporter || isAssignee;
  }

  if (role === 'viewer' && workspace.settings?.allowViewersViewAll === false) {
    return isReporter;
  }

  return true;
};

export const buildIncidentVisibilityFilter = ({ workspace, membership, userId }) => {
  const filter = { workspaceId: workspace._id };
  if (membership.role === 'engineer' && workspace.settings?.allowEngineersViewAll === false) {
    filter.$or = [{ assigneeId: userId }, { reporterId: userId }];
  } else if (membership.role === 'viewer' && workspace.settings?.allowViewersViewAll === false) {
    filter.reporterId = userId;
  }
  return filter;
};
