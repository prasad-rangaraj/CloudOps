import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController.js';
import * as incidentController from '../controllers/incidentController.js';
import * as invitationController from '../controllers/invitationController.js';
import * as workspaceController from '../controllers/workspaceController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { uploadIncidentAttachments } from '../middleware/uploadMiddleware.js';
import { validateBody, validateQuery } from '../middleware/validateMiddleware.js';
import { requireWorkspaceMember } from '../middleware/workspaceMiddleware.js';
import { createIncidentSchema, listIncidentsQuerySchema } from '../validators/incidentValidator.js';
import { createInvitationSchema } from '../validators/invitationValidator.js';
import {
  createWorkspaceSchema,
  updateMemberRoleSchema,
  updateWorkspaceSchema,
} from '../validators/workspaceValidator.js';

const router = Router();

router.use(authenticate);

router.post('/', validateBody(createWorkspaceSchema), workspaceController.createWorkspace);
router.get('/', workspaceController.listWorkspaces);

router.get('/:id', requireWorkspaceMember, workspaceController.getWorkspace);
router.patch(
  '/:id',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  validateBody(updateWorkspaceSchema),
  workspaceController.updateWorkspace
);
router.delete(
  '/:id',
  requireWorkspaceMember,
  requireRole('owner'),
  workspaceController.deleteWorkspace
);

// Invitations
router.post(
  '/:id/invitations',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  validateBody(createInvitationSchema),
  invitationController.createInvitation
);
router.get(
  '/:id/invitations',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  invitationController.listInvitations
);
router.delete(
  '/:id/invitations/:invitationId',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  invitationController.revokeInvitation
);

// Members
router.get('/:id/members', requireWorkspaceMember, workspaceController.listMembers);
router.patch(
  '/:id/members/:userId',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  validateBody(updateMemberRoleSchema),
  workspaceController.updateMemberRole
);
router.delete(
  '/:id/members/:userId',
  requireWorkspaceMember,
  requireRole('owner', 'admin'),
  workspaceController.removeMember
);
router.delete('/:id/leave', requireWorkspaceMember, workspaceController.leaveWorkspace);

// Workspace-scoped Incidents
router.post(
  '/:id/incidents',
  requireWorkspaceMember,
  uploadIncidentAttachments.array('attachments', 5),
  validateBody(createIncidentSchema),
  incidentController.createIncident
);
router.get(
  '/:id/incidents',
  requireWorkspaceMember,
  validateQuery(listIncidentsQuerySchema),
  incidentController.listIncidents
);
router.get(
  '/:id/incidents/export',
  requireWorkspaceMember,
  incidentController.exportIncidentsCsv
);

// Analytics & Activity
router.get('/:id/analytics', requireWorkspaceMember, analyticsController.getAnalytics);
router.get('/:id/activities', requireWorkspaceMember, workspaceController.listActivities);

export default router;
