import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import Comment from '../models/Comment.js';
import Incident from '../models/Incident.js';
import Membership from '../models/Membership.js';
import Workspace from '../models/Workspace.js';
import { emitToWorkspace } from '../sockets/socketServer.js';
import { ApiError } from '../utils/ApiError.js';
import { recordActivity } from './activityService.js';
import { createNotification } from './notificationService.js';

const PRIORITY_RANK = { critical: 4, high: 3, medium: 2, low: 1 };

const populateIncidentQuery = (query) =>
  query
    .populate('reporterId', 'name email avatar jobTitle')
    .populate('assigneeId', 'name email avatar jobTitle');

const validateAssigneeInWorkspace = async (workspaceId, assigneeId) => {
  if (!assigneeId) return null;
  if (!mongoose.Types.ObjectId.isValid(assigneeId)) {
    throw new ApiError(400, 'Invalid assignee ID', 'INVALID_OBJECT_ID');
  }
  const member = await Membership.findOne({ workspaceId, userId: assigneeId });
  if (!member) {
    throw new ApiError(400, 'Assignee must be a member of this workspace', 'INVALID_ASSIGNEE');
  }
  return assigneeId;
};

export const createIncident = async ({ workspace, membership, user, data, files = [] }) => {
  if (data.assigneeId && !['owner', 'admin'].includes(membership.role)) {
    throw new ApiError(403, 'Only workspace owners or admins can assign incidents', 'FORBIDDEN');
  }

  const validAssigneeId = await validateAssigneeInWorkspace(workspace._id, data.assigneeId);

  const updatedWorkspace = await Workspace.findOneAndUpdate(
    { _id: workspace._id },
    { $inc: { incidentSeq: 1 } },
    { new: true }
  );

  const incidentNumber = `INC-${String(updatedWorkspace.incidentSeq).padStart(4, '0')}`;

  const attachments = files.map((file) => ({
    filename: file.filename,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    url: `/uploads/${file.filename}`,
  }));

  const incident = await Incident.create({
    incidentNumber,
    workspaceId: workspace._id,
    title: data.title,
    description: data.description,
    category: data.category,
    environment: data.environment || workspace.settings?.defaultEnvironment || 'production',
    priority: data.priority || workspace.settings?.defaultPriority || 'medium',
    status: 'open',
    reporterId: user._id,
    assigneeId: validAssigneeId,
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    attachments,
  });

  const populated = await populateIncidentQuery(Incident.findById(incident._id));

  await recordActivity({
    workspaceId: workspace._id,
    incidentId: incident._id,
    actorId: user._id,
    action: 'incident.created',
    description: `Created ${incidentNumber}: ${incident.title}`,
  });

  if (validAssigneeId) {
    await createNotification({
      workspaceId: workspace._id,
      recipientId: validAssigneeId,
      actorId: user._id,
      type: 'incident_assigned',
      message: `${user.name} assigned ${incidentNumber} (${incident.title}) to you`,
      resourceId: incident._id,
      resourceType: 'incident',
    });

    emitToWorkspace(workspace._id, 'incident:assigned', {
      workspaceId: workspace._id.toString(),
      incident: populated,
    });
  }

  emitToWorkspace(workspace._id, 'incident:created', {
    workspaceId: workspace._id.toString(),
    incident: populated,
  });

  return populated;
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

export const listIncidents = async ({ workspace, membership, userId, query }) => {
  const baseFilter = buildIncidentVisibilityFilter({ workspace, membership, userId });
  const andConditions = [baseFilter];

  if (query.status && query.status !== 'all') {
    andConditions.push({ status: query.status });
  }
  if (query.priority && query.priority !== 'all') {
    andConditions.push({ priority: query.priority });
  }
  if (query.category && query.category !== 'all') {
    andConditions.push({ category: query.category });
  }
  if (query.environment && query.environment !== 'all') {
    andConditions.push({ environment: query.environment });
  }

  if (query.assigneeId && query.assigneeId !== 'all') {
    if (query.assigneeId === 'unassigned') {
      andConditions.push({ assigneeId: null });
    } else if (query.assigneeId === 'me') {
      andConditions.push({ assigneeId: userId });
    } else if (mongoose.Types.ObjectId.isValid(query.assigneeId)) {
      andConditions.push({ assigneeId: new mongoose.Types.ObjectId(query.assigneeId) });
    } else {
      throw new ApiError(400, 'Invalid assignee filter ID', 'INVALID_OBJECT_ID');
    }
  }

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    andConditions.push({
      $or: [{ title: regex }, { description: regex }, { incidentNumber: regex }],
    });
  }

  const finalFilter = andConditions.length === 1 ? andConditions[0] : { $and: andConditions };
  const page = Number(query.page) || 1;
  const limit = Number(query.limit) || 10;
  const skip = (page - 1) * limit;
  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;

  if (query.sortBy === 'priority') {
    const [allMatched, total] = await Promise.all([
      populateIncidentQuery(Incident.find(finalFilter)),
      Incident.countDocuments(finalFilter),
    ]);

    allMatched.sort((a, b) => {
      const diff = (PRIORITY_RANK[a.priority] || 0) - (PRIORITY_RANK[b.priority] || 0);
      if (diff !== 0) return diff * sortDirection;
      return (new Date(b.createdAt) - new Date(a.createdAt));
    });

    const incidents = allMatched.slice(skip, skip + limit);
    return {
      incidents,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  const sortField = ['createdAt', 'updatedAt', 'dueDate'].includes(query.sortBy)
    ? query.sortBy
    : 'createdAt';

  const [incidents, total] = await Promise.all([
    populateIncidentQuery(
      Incident.find(finalFilter)
        .sort({ [sortField]: sortDirection, _id: -1 })
        .skip(skip)
        .limit(limit)
    ),
    Incident.countDocuments(finalFilter),
  ]);

  return {
    incidents,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const getIncidentById = async (incidentId) => {
  return populateIncidentQuery(Incident.findById(incidentId));
};

export const updateIncident = async ({ incident, workspace, membership, user, updates }) => {
  const role = membership.role;
  const isManager = ['owner', 'admin'].includes(role);
  const isAssignedEngineer =
    role === 'engineer' &&
    ((incident.assigneeId && incident.assigneeId.toString() === user._id.toString()) ||
      incident.reporterId.toString() === user._id.toString());

  if (role === 'viewer') {
    throw new ApiError(403, 'Viewers cannot modify incidents', 'FORBIDDEN');
  }

  const adminOnlyFields = ['title', 'description', 'priority', 'category', 'environment', 'assigneeId', 'dueDate'];
  const isEngineerSelfClaim =
    role === 'engineer' &&
    !incident.assigneeId &&
    updates.assigneeId &&
    updates.assigneeId.toString() === user._id.toString();

  if (!isManager) {
    const restrictedFields = isEngineerSelfClaim
      ? adminOnlyFields.filter((f) => f !== 'assigneeId')
      : adminOnlyFields;
    const attemptedAdminFields = restrictedFields.filter((f) => updates[f] !== undefined);
    if (attemptedAdminFields.length > 0) {
      throw new ApiError(
        403,
        `Only owners or admins can update: ${attemptedAdminFields.join(', ')}`,
        'FORBIDDEN'
      );
    }
    if (!isAssignedEngineer && !isEngineerSelfClaim) {
      throw new ApiError(
        403,
        'Engineers can only claim unassigned incidents or update status and resolution for incidents assigned to or reported by them',
        'FORBIDDEN'
      );
    }
  }

  const previousStatus = incident.status;
  const previousPriority = incident.priority;
  const previousAssigneeId = incident.assigneeId ? incident.assigneeId.toString() : null;

  if (updates.assigneeId !== undefined) {
    const validAssigneeId = await validateAssigneeInWorkspace(workspace._id, updates.assigneeId);
    incident.assigneeId = validAssigneeId;
  }

  if (updates.title !== undefined) incident.title = updates.title;
  if (updates.description !== undefined) incident.description = updates.description;
  if (updates.priority !== undefined) incident.priority = updates.priority;
  if (updates.category !== undefined) incident.category = updates.category;
  if (updates.environment !== undefined) incident.environment = updates.environment;
  if (updates.dueDate !== undefined) {
    incident.dueDate = updates.dueDate ? new Date(updates.dueDate) : null;
  }
  if (updates.resolution !== undefined) incident.resolution = updates.resolution;

  if (updates.status !== undefined) {
    incident.status = updates.status;
    if (updates.status === 'resolved' && previousStatus !== 'resolved') {
      incident.resolvedAt = new Date();
    } else if (updates.status !== 'resolved') {
      incident.resolvedAt = null;
    }
  }

  await incident.save();
  const populated = await populateIncidentQuery(Incident.findById(incident._id));

  const newAssigneeId = incident.assigneeId ? incident.assigneeId.toString() : null;
  const notifyRecipients = new Set();
  if (incident.reporterId) notifyRecipients.add(incident.reporterId.toString());
  if (newAssigneeId) notifyRecipients.add(newAssigneeId);

  if (updates.assigneeId !== undefined && newAssigneeId !== previousAssigneeId) {
    await recordActivity({
      workspaceId: workspace._id,
      incidentId: incident._id,
      actorId: user._id,
      action: 'incident.assigned',
      description: newAssigneeId
        ? `Assigned ${incident.incidentNumber} to ${populated.assigneeId?.name || 'engineer'}`
        : `Unassigned ${incident.incidentNumber}`,
    });

    if (newAssigneeId) {
      await createNotification({
        workspaceId: workspace._id,
        recipientId: newAssigneeId,
        actorId: user._id,
        type: 'incident_assigned',
        message: `${user.name} assigned ${incident.incidentNumber} (${incident.title}) to you`,
        resourceId: incident._id,
        resourceType: 'incident',
      });
    }

    emitToWorkspace(workspace._id, 'incident:assigned', {
      workspaceId: workspace._id.toString(),
      incident: populated,
    });
  }

  if (updates.priority !== undefined && incident.priority !== previousPriority) {
    await recordActivity({
      workspaceId: workspace._id,
      incidentId: incident._id,
      actorId: user._id,
      action: 'incident.priority_changed',
      description: `Changed priority of ${incident.incidentNumber} from ${previousPriority} to ${incident.priority}`,
    });

    for (const recipientId of notifyRecipients) {
      await createNotification({
        workspaceId: workspace._id,
        recipientId,
        actorId: user._id,
        type: 'incident_priority_changed',
        message: `${user.name} changed ${incident.incidentNumber} priority to ${incident.priority}`,
        resourceId: incident._id,
        resourceType: 'incident',
      });
    }
  }

  if (updates.status !== undefined && incident.status !== previousStatus) {
    await recordActivity({
      workspaceId: workspace._id,
      incidentId: incident._id,
      actorId: user._id,
      action: 'incident.status_changed',
      description: `Updated ${incident.incidentNumber} status from ${previousStatus} to ${incident.status}`,
    });

    for (const recipientId of notifyRecipients) {
      await createNotification({
        workspaceId: workspace._id,
        recipientId,
        actorId: user._id,
        type: 'incident_status_changed',
        message: `${user.name} marked ${incident.incidentNumber} as ${incident.status.replace('_', ' ')}`,
        resourceId: incident._id,
        resourceType: 'incident',
      });
    }
  }

  emitToWorkspace(workspace._id, 'incident:updated', {
    workspaceId: workspace._id.toString(),
    incident: populated,
  });

  return populated;
};

export const deleteIncident = async ({ incident, workspace, user }) => {
  await Promise.all([
    Comment.deleteMany({ incidentId: incident._id }),
    Activity.deleteMany({ incidentId: incident._id }),
    Incident.deleteOne({ _id: incident._id }),
  ]);

  await recordActivity({
    workspaceId: workspace._id,
    actorId: user._id,
    action: 'incident.deleted',
    description: `Deleted incident ${incident.incidentNumber}: ${incident.title}`,
  });

  emitToWorkspace(workspace._id, 'incident:deleted', {
    workspaceId: workspace._id.toString(),
    incidentId: incident._id.toString(),
  });
};

export const exportWorkspaceIncidentsCsv = async ({ workspace, membership, userId }) => {
  const filter = buildIncidentVisibilityFilter({ workspace, membership, userId });
  const incidents = await populateIncidentQuery(
    Incident.find(filter).sort({ createdAt: -1 })
  );

  const escapeCsv = (value) => {
    const str = String(value ?? '');
    return `"${str.replace(/"/g, '""')}"`;
  };

  const headers = [
    'Incident ID',
    'Title',
    'Priority',
    'Status',
    'Category',
    'Environment',
    'Assignee',
    'Reporter',
    'Created At',
    'Resolved At',
  ];

  const rows = incidents.map((inc) => [
    inc.incidentNumber,
    inc.title,
    inc.priority,
    inc.status,
    inc.category,
    inc.environment,
    inc.assigneeId?.name || 'Unassigned',
    inc.reporterId?.name || 'Unknown',
    inc.createdAt ? new Date(inc.createdAt).toISOString() : '',
    inc.resolvedAt ? new Date(inc.resolvedAt).toISOString() : '',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
};
