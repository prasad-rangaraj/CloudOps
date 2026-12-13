import env from '../config/env.js';
import * as invitationService from '../services/invitationService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createInvitation = asyncHandler(async (req, res) => {
  const { invitation, inviteToken } = await invitationService.createInvitation({
    workspace: req.workspace,
    email: req.body.email,
    role: req.body.role,
    invitedByUser: req.user,
    actorRole: req.membership.role,
  });

  const inviteUrl = `${env.clientUrl}/accept-invite?token=${inviteToken}`;

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Invitation created successfully',
    data: {
      invitation,
      inviteToken,
      inviteUrl,
    },
  });
});

export const listInvitations = asyncHandler(async (req, res) => {
  const invitations = await invitationService.listWorkspaceInvitations(req.workspace._id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pending invitations retrieved',
    data: { invitations },
  });
});

export const revokeInvitation = asyncHandler(async (req, res) => {
  await invitationService.revokeInvitation({
    workspaceId: req.workspace._id,
    invitationId: req.params.invitationId,
  });
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Invitation revoked',
  });
});

export const previewInvitation = asyncHandler(async (req, res) => {
  const invitation = await invitationService.previewInvitation(req.params.token);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Invitation details retrieved',
    data: { invitation },
  });
});

export const acceptInvitation = asyncHandler(async (req, res) => {
  const result = await invitationService.acceptInvitation({
    rawToken: req.body.token,
    user: req.user,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Invitation accepted successfully',
    data: {
      workspace: {
        ...result.workspace.toJSON(),
        role: result.membership.role,
      },
      membership: result.membership,
    },
  });
});

export const listMyInvitations = asyncHandler(async (req, res) => {
  const invitations = await invitationService.listMyPendingInvitations(req.user.email);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Your pending invitations retrieved',
    data: { invitations },
  });
});

export const acceptInvitationById = asyncHandler(async (req, res) => {
  const result = await invitationService.acceptInvitationById({
    invitationId: req.params.id,
    user: req.user,
  });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Invitation accepted successfully',
    data: {
      workspace: {
        ...result.workspace.toJSON(),
        role: result.membership.role,
      },
      membership: result.membership,
    },
  });
});
