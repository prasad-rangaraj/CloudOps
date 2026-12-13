import Activity from '../models/Activity.js';
import { emitToWorkspace } from '../sockets/socketServer.js';

export const recordActivity = async ({
  workspaceId,
  incidentId = null,
  actorId,
  action,
  description,
  metadata = {},
}) => {
  const activity = await Activity.create({
    workspaceId,
    incidentId,
    actorId,
    action,
    description,
    metadata,
  });

  const populated = await activity.populate('actorId', 'name email avatar');
  emitToWorkspace(workspaceId, 'workspace:activity', {
    workspaceId: workspaceId.toString(),
    activity: populated,
  });

  return populated;
};

export const listIncidentActivities = async (incidentId) => {
  return Activity.find({ incidentId })
    .populate('actorId', 'name email avatar')
    .sort({ createdAt: -1 });
};

export const listWorkspaceActivities = async (workspaceId, limit = 25) => {
  const safeLimit = Math.min(Number(limit) || 25, 100);
  return Activity.find({ workspaceId })
    .populate('actorId', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(safeLimit);
};
