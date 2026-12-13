import Activity from '../models/Activity.js';
import * as workspaceService from '../services/workspaceService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createWorkspace = asyncHandler(async (req, res) => {
  const { workspace, membership } = await workspaceService.createWorkspace({
    ...req.body,
    ownerId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Workspace created successfully',
    data: {
      workspace: {
        ...workspace.toJSON(),
        role: membership.role,
        memberCount: 1,
      },
    },
  });
});

export const listWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await workspaceService.getUserWorkspaces(req.user._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspaces retrieved',
    data: { workspaces },
  });
});

export const getWorkspace = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace retrieved',
    data: {
      workspace: {
        ...req.workspace.toJSON(),
        role: req.membership.role,
      },
    },
  });
});

export const updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await workspaceService.updateWorkspace({
    workspace: req.workspace,
    updates: req.body,
    actorId: req.user._id,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace updated successfully',
    data: { workspace },
  });
});

export const deleteWorkspace = asyncHandler(async (req, res) => {
  await workspaceService.deleteWorkspace(req.workspace._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace deleted successfully',
  });
});

export const listMembers = asyncHandler(async (req, res) => {
  const members = await workspaceService.listWorkspaceMembers(req.workspace._id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace members retrieved',
    data: { members },
  });
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const membership = await workspaceService.updateMemberRole({
    workspace: req.workspace,
    targetUserId: req.params.userId,
    newRole: req.body.role,
    actorMembership: req.membership,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Member role updated successfully',
    data: { membership },
  });
});

export const removeMember = asyncHandler(async (req, res) => {
  await workspaceService.removeWorkspaceMember({
    workspace: req.workspace,
    targetUserId: req.params.userId,
    actorMembership: req.membership,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Member removed from workspace',
  });
});

export const leaveWorkspace = asyncHandler(async (req, res) => {
  await workspaceService.leaveWorkspace({
    workspace: req.workspace,
    membership: req.membership,
    user: req.user,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'You have left the workspace',
  });
});

export const listActivities = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 25, 100);
  const activities = await Activity.find({ workspaceId: req.workspace._id })
    .populate('actorId', 'name email avatar')
    .sort({ createdAt: -1 })
    .limit(limit);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Workspace activities retrieved',
    data: { activities },
  });
});
