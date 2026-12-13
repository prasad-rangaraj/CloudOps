import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import Comment from '../models/Comment.js';
import Incident from '../models/Incident.js';
import Invitation from '../models/Invitation.js';
import Membership from '../models/Membership.js';
import Notification from '../models/Notification.js';
import Workspace from '../models/Workspace.js';
import { ApiError } from '../utils/ApiError.js';
import { kickUserFromWorkspace } from '../sockets/socketServer.js';
import { recordActivity } from './activityService.js';

const slugify = (name) => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'workspace';
  const suffix = crypto.randomBytes(3).toString('hex');
  return `${base}-${suffix}`;
};

export const createWorkspace = async ({ name, description, ownerId }) => {
  const workspace = await Workspace.create({
    name,
    slug: slugify(name),
    description: description || '',
    ownerId,
  });

  const membership = await Membership.create({
    workspaceId: workspace._id,
    userId: ownerId,
    role: 'owner',
  });

  await recordActivity({
    workspaceId: workspace._id,
    actorId: ownerId,
    action: 'workspace.created',
    description: `Created workspace "${workspace.name}"`,
  });

  return { workspace, membership };
};

export const getUserWorkspaces = async (userId) => {
  const memberships = await Membership.find({ userId })
    .populate('workspaceId')
    .sort({ joinedAt: -1 });

  const workspaceIds = memberships
    .map((m) => m.workspaceId?._id)
    .filter(Boolean);

  const memberCounts = await Membership.aggregate([
    { $match: { workspaceId: { $in: workspaceIds } } },
    { $group: { _id: '$workspaceId', count: { $sum: 1 } } },
  ]);

  const countMap = new Map(memberCounts.map((item) => [item._id.toString(), item.count]));

  return memberships
    .filter((m) => m.workspaceId)
    .map((m) => ({
      ...m.workspaceId.toJSON(),
      role: m.role,
      joinedAt: m.joinedAt,
      memberCount: countMap.get(m.workspaceId._id.toString()) || 1,
    }));
};

export const updateWorkspace = async ({ workspace, updates, actorId }) => {
  if (updates.name !== undefined) workspace.name = updates.name;
  if (updates.description !== undefined) workspace.description = updates.description;
  if (updates.logo !== undefined) workspace.logo = updates.logo;
  if (updates.settings) {
    workspace.settings = {
      ...(workspace.settings?.toObject?.() || workspace.settings || {}),
      ...updates.settings,
    };
  }

  await workspace.save();

  await recordActivity({
    workspaceId: workspace._id,
    actorId,
    action: 'workspace.updated',
    description: `Updated workspace settings for "${workspace.name}"`,
  });

  return workspace;
};

export const deleteWorkspace = async (workspaceId) => {
  await Promise.all([
    Comment.deleteMany({ workspaceId }),
    Incident.deleteMany({ workspaceId }),
    Invitation.deleteMany({ workspaceId }),
    Notification.deleteMany({ workspaceId }),
    Activity.deleteMany({ workspaceId }),
    Membership.deleteMany({ workspaceId }),
    Workspace.deleteOne({ _id: workspaceId }),
  ]);
};

export const listWorkspaceMembers = async (workspaceId, { search } = {}) => {
  const memberships = await Membership.find({ workspaceId })
    .populate('userId', 'name email avatar jobTitle isActive createdAt')
    .sort({ joinedAt: 1 });

  const incidentStats = await Incident.aggregate([
    { $match: { workspaceId: new mongoose.Types.ObjectId(workspaceId) } },
    {
      $group: {
        _id: '$assigneeId',
        assignedCount: { $sum: 1 },
        resolvedCount: {
          $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] },
        },
      },
    },
  ]);

  const statsMap = new Map(
    incidentStats
      .filter((s) => s._id)
      .map((s) => [s._id.toString(), { assignedCount: s.assignedCount, resolvedCount: s.resolvedCount }])
  );

  let members = memberships
    .filter((m) => m.userId)
    .map((m) => {
      const uid = m.userId._id.toString();
      const stats = statsMap.get(uid) || { assignedCount: 0, resolvedCount: 0 };
      return {
        _id: m._id,
        user: m.userId,
        role: m.role,
        joinedAt: m.joinedAt,
        stats,
      };
    });

  if (search) {
    const q = search.toLowerCase();
    members = members.filter(
      (m) =>
        m.user.name.toLowerCase().includes(q) ||
        m.user.email.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q)
    );
  }

  return members;
};

export const updateMemberRole = async ({ workspace, targetUserId, newRole, actorMembership }) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new ApiError(400, 'Invalid user ID', 'INVALID_OBJECT_ID');
  }

  const targetMembership = await Membership.findOne({
    workspaceId: workspace._id,
    userId: targetUserId,
  }).populate('userId', 'name email');

  if (!targetMembership) {
    throw new ApiError(404, 'Member not found in this workspace', 'NOT_FOUND');
  }

  if (targetMembership.role === 'owner') {
    throw new ApiError(403, 'Workspace owner role cannot be modified', 'FORBIDDEN');
  }

  if (actorMembership.role === 'admin' && targetMembership.role === 'admin') {
    throw new ApiError(403, 'Admins cannot modify another admin role', 'FORBIDDEN');
  }

  if (actorMembership.role === 'admin' && newRole === 'admin') {
    throw new ApiError(403, 'Only workspace owners can promote members to admin', 'FORBIDDEN');
  }

  const previousRole = targetMembership.role;
  targetMembership.role = newRole;
  await targetMembership.save();

  await recordActivity({
    workspaceId: workspace._id,
    actorId: actorMembership.userId,
    action: 'member.role_updated',
    description: `Changed ${targetMembership.userId.name}'s role from ${previousRole} to ${newRole}`,
  });

  return targetMembership;
};

export const removeWorkspaceMember = async ({ workspace, targetUserId, actorMembership }) => {
  if (!mongoose.Types.ObjectId.isValid(targetUserId)) {
    throw new ApiError(400, 'Invalid user ID', 'INVALID_OBJECT_ID');
  }

  const targetMembership = await Membership.findOne({
    workspaceId: workspace._id,
    userId: targetUserId,
  }).populate('userId', 'name email');

  if (!targetMembership) {
    throw new ApiError(404, 'Member not found in this workspace', 'NOT_FOUND');
  }

  if (targetMembership.role === 'owner') {
    throw new ApiError(403, 'Workspace owner cannot be removed', 'FORBIDDEN');
  }

  if (actorMembership.role === 'admin' && targetMembership.role === 'admin') {
    throw new ApiError(403, 'Admins cannot remove another admin', 'FORBIDDEN');
  }

  await Membership.deleteOne({ _id: targetMembership._id });
  await kickUserFromWorkspace(targetUserId, workspace._id);

  // Unassign open/in_progress incidents assigned to the removed member
  await Incident.updateMany(
    { workspaceId: workspace._id, assigneeId: targetUserId, status: { $ne: 'resolved' } },
    { $set: { assigneeId: null } }
  );

  await recordActivity({
    workspaceId: workspace._id,
    actorId: actorMembership.userId,
    action: 'member.removed',
    description: `Removed ${targetMembership.userId.name} from workspace`,
  });
};

export const leaveWorkspace = async ({ workspace, membership, user }) => {
  if (membership.role === 'owner') {
    throw new ApiError(
      400,
      'Workspace owners cannot leave. Delete the workspace instead.',
      'OWNER_CANNOT_LEAVE'
    );
  }

  await Membership.deleteOne({ _id: membership._id });
  await kickUserFromWorkspace(user._id, workspace._id);

  await Incident.updateMany(
    { workspaceId: workspace._id, assigneeId: user._id, status: { $ne: 'resolved' } },
    { $set: { assigneeId: null } }
  );

  await recordActivity({
    workspaceId: workspace._id,
    actorId: user._id,
    action: 'member.left',
    description: `${user.name} left the workspace`,
  });
};
