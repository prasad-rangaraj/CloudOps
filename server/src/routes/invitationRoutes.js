import { Router } from 'express';
import * as invitationController from '../controllers/invitationController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { acceptInvitationSchema } from '../validators/invitationValidator.js';

const router = Router();

// Intentionally unauthenticated so invitees with an unguessable 32-byte token
// can preview workspace details before signing in or registering.
router.get('/preview/:token', invitationController.previewInvitation);
router.get('/mine', authenticate, invitationController.listMyInvitations);
router.post(
  '/accept',
  authenticate,
  validateBody(acceptInvitationSchema),
  invitationController.acceptInvitation
);
router.post('/:id/accept', authenticate, invitationController.acceptInvitationById);

export default router;
