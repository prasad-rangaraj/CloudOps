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
