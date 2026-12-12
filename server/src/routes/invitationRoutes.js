import { Router } from 'express';
import * as invitationController from '../controllers/invitationController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateMiddleware.js';
import { acceptInvitationSchema } from '../validators/invitationValidator.js';

const router = Router();

router.get('/preview/:token', invitationController.previewInvitation);
router.post(
  '/accept',
  authenticate,
  validateBody(acceptInvitationSchema),
  invitationController.acceptInvitation
);

export default router;
