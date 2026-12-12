import { Router } from 'express';
import * as commentController from '../controllers/commentController.js';
import * as incidentController from '../controllers/incidentController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { requireIncidentWorkspaceMember } from '../middleware/workspaceMiddleware.js';
import { createCommentSchema } from '../validators/commentValidator.js';
import { updateIncidentSchema } from '../validators/incidentValidator.js';

const router = Router();

router.use(authenticate);

router.get('/:id', requireIncidentWorkspaceMember, incidentController.getIncident);
router.patch(
  '/:id',
  requireIncidentWorkspaceMember,
  validateBody(updateIncidentSchema),
  incidentController.updateIncident
);
router.delete(
  '/:id',
  requireIncidentWorkspaceMember,
  requireRole('owner', 'admin'),
  incidentController.deleteIncident
);

router.post(
  '/:id/comments',
  requireIncidentWorkspaceMember,
  validateBody(createCommentSchema),
  commentController.createComment
);
router.get('/:id/comments', requireIncidentWorkspaceMember, commentController.listComments);
router.get('/:id/activities', requireIncidentWorkspaceMember, incidentController.listIncidentActivities);

export default router;
