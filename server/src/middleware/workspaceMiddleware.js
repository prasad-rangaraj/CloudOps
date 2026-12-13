import mongoose from 'mongoose';
import Membership from '../models/Membership.js';
import Workspace from '../models/Workspace.js';
import Incident from '../models/Incident.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewIncident } from '../utils/incidentPolicy.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireWorkspaceMember = asyncHandler(async (req, _res, next) => {
  const workspaceId = req.params.workspaceId || req.params.id;
  if (!workspaceId || !mongoose.Types.ObjectId.isValid(workspaceId)) {
    throw new ApiError(400, 'Invalid workspace ID', 'INVALID_OBJECT_ID');
  }

  const [workspace, membership] = await Promise.all([
    Workspace.findById(workspaceId),
    Membership.findOne({ workspaceId, userId: req.user._id }),
  ]);

  if (!workspace) {
    throw new ApiError(404, 'Workspace not found', 'NOT_FOUND');
  }

  if (!membership) {
    throw new ApiError(403, 'Workspace access denied', 'FORBIDDEN');
  }

  req.workspace = workspace;
  req.membership = membership;
  next();
});

export const requireIncidentWorkspaceMember = asyncHandler(async (req, _res, next) => {
  const incidentId = req.params.incidentId || req.params.id;
  if (!incidentId || !mongoose.Types.ObjectId.isValid(incidentId)) {
    throw new ApiError(400, 'Invalid incident ID', 'INVALID_OBJECT_ID');
  }

  const incident = await Incident.findById(incidentId);
  if (!incident) {
    throw new ApiError(404, 'Incident not found', 'NOT_FOUND');
  }

  const [workspace, membership] = await Promise.all([
    Workspace.findById(incident.workspaceId),
    Membership.findOne({ workspaceId: incident.workspaceId, userId: req.user._id }),
  ]);

  if (!workspace || !membership) {
    throw new ApiError(403, 'Workspace access denied', 'FORBIDDEN');
  }

  // Enforce workspace-level visibility policies via shared policy helper
  if (
    !canViewIncident({
      role: membership.role,
      userId: req.user._id,
      incident,
      workspace,
    })
  ) {
    throw new ApiError(403, 'You do not have permission to view this incident', 'FORBIDDEN');
  }

  req.incident = incident;
  req.workspace = workspace;
  req.membership = membership;
  next();
});
