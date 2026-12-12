import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Membership from '../models/Membership.js';
import { emitToWorkspace } from '../sockets/socketServer.js';
import { ApiError } from '../utils/ApiError.js';
import { recordActivity } from './activityService.js';
import { createNotification } from './notificationService.js';

export const addComment = async ({ incident, workspace, membership, user, content, mentions = [] }) => {
  if (membership.role === 'viewer' && workspace.settings?.allowViewersComment === false) {
    throw new ApiError(403, 'Viewers are not permitted to comment in this workspace', 'FORBIDDEN');
  }

  const validMentionIds = [];
  for (const id of mentions) {
    if (mongoose.Types.ObjectId.isValid(id)) {
      const isMember = await Membership.exists({ workspaceId: workspace._id, userId: id });
      if (isMember) validMentionIds.push(id);
    }
  }

  const comment = await Comment.create({
    incidentId: incident._id,
    workspaceId: workspace._id,
    authorId: user._id,
    content,
    mentions: validMentionIds,
  });

  const populated = await Comment.findById(comment._id)
    .populate('authorId', 'name email avatar jobTitle')
    .populate('mentions', 'name email');

  await recordActivity({
    workspaceId: workspace._id,
    incidentId: incident._id,
    actorId: user._id,
    action: 'comment.created',
    description: `Commented on ${incident.incidentNumber}`,
  });

  const notified = new Set();

  for (const mentionedUserId of validMentionIds) {
    const uid = mentionedUserId.toString();
    if (uid !== user._id.toString()) {
      notified.add(uid);
      await createNotification({
        workspaceId: workspace._id,
        recipientId: uid,
        actorId: user._id,
        type: 'incident_mentioned',
        message: `${user.name} mentioned you on ${incident.incidentNumber}`,
        resourceId: incident._id,
        resourceType: 'incident',
      });
    }
  }

  const stakeholders = [incident.reporterId?.toString(), incident.assigneeId?.toString()].filter(Boolean);
  for (const recipientId of stakeholders) {
    if (!notified.has(recipientId) && recipientId !== user._id.toString()) {
      notified.add(recipientId);
      await createNotification({
        workspaceId: workspace._id,
        recipientId,
        actorId: user._id,
        type: 'incident_commented',
        message: `${user.name} commented on ${incident.incidentNumber}: "${content.slice(0, 80)}"`,
        resourceId: incident._id,
        resourceType: 'incident',
      });
    }
  }

  emitToWorkspace(workspace._id, 'comment:created', {
    workspaceId: workspace._id.toString(),
    incidentId: incident._id.toString(),
    comment: populated,
  });

  return populated;
};

export const listIncidentComments = async (incidentId) => {
  return Comment.find({ incidentId })
    .populate('authorId', 'name email avatar jobTitle')
    .populate('mentions', 'name email')
    .sort({ createdAt: 1 });
};
