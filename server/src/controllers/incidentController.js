import Activity from '../models/Activity.js';
import * as incidentService from '../services/incidentService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.createIncident({
    workspace: req.workspace,
    membership: req.membership,
    user: req.user,
    data: req.body,
    files: req.files || [],
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident created successfully',
    data: { incident },
  });
});

export const listIncidents = asyncHandler(async (req, res) => {
  const result = await incidentService.listIncidents({
    workspace: req.workspace,
    membership: req.membership,
    userId: req.user._id,
    query: req.query,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incidents retrieved',
    data: { incidents: result.incidents },
    meta: { pagination: result.pagination },
  });
});

export const getIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.getIncidentById(req.incident._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident details retrieved',
    data: { incident, role: req.membership.role },
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await incidentService.updateIncident({
    incident: req.incident,
    workspace: req.workspace,
    membership: req.membership,
    user: req.user,
    updates: req.body,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident updated successfully',
    data: { incident },
  });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  await incidentService.deleteIncident({
    incident: req.incident,
    workspace: req.workspace,
    user: req.user,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident deleted successfully',
  });
});

export const listIncidentActivities = asyncHandler(async (req, res) => {
  const activities = await Activity.find({ incidentId: req.incident._id })
    .populate('actorId', 'name email avatar')
    .sort({ createdAt: -1 });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident activity timeline retrieved',
    data: { activities },
  });
});

export const exportIncidentsCsv = asyncHandler(async (req, res) => {
  const csv = await incidentService.exportWorkspaceIncidentsCsv({
    workspace: req.workspace,
    membership: req.membership,
    userId: req.user._id,
  });

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="cloudops-${req.workspace.slug}-incidents.csv"`
  );
  return res.status(200).send(csv);
});
