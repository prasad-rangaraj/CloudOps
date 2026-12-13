import Invitation from '../models/Invitation.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { generateInviteToken, hashToken } from '../utils/tokenUtils.js';
import { recordActivity } from './activityService.js';
import { createNotification } from './notificationService.js';

const INVITE_TTL_DAYS = 7;

export const createInvitation = async ({ workspace, email, role, invitedByUser, actorRole }) => {
  if (role === 'admin' && actorRole !== 'owner') {
    throw new ApiError(403, 'Only workspace owners can invite new admins', 'FORBIDDEN');
  }
  const normalizedEmail = email.toLowerCase();

  // Check if user is already a member
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    const existingMembership = await Membership.findOne({
      workspaceId: workspace._id,
      userId: existingUser._id,
    });
    if (existingMembership) {
      throw new ApiError(409, 'This user is already a member of the workspace', 'CONFLICT');
    }
  }

  // Revoke any previous pending invitation for the same email in this workspace
  await Invitation.deleteMany({
    workspaceId: workspace._id,
    email: normalizedEmail,
    acceptedAt: null,
  });

  const { rawToken, tokenHash } = generateInviteToken();
  const expiresAt = new Date(Date.now() + INVITE_TTL_DAYS * 24 * 60 * 60 * 1000);

  const invitation = await Invitation.create({
    workspaceId: workspace._id,
    email: normalizedEmail,
    role,
    tokenHash,
    invitedBy: invitedByUser._id,
    expiresAt,
  });

  if (existingUser) {
    await createNotification({
      workspaceId: workspace._id,
      recipientId: existingUser._id,
      actorId: invitedByUser._id,
      type: 'invitation_received',
      message: `${invitedByUser.name} invited you to join "${workspace.name}" as ${role}`,
      resourceId: invitation._id,
      resourceType: 'invitation',
    });
  }

  await recordActivity({
    workspaceId: workspace._id,
    actorId: invitedByUser._id,
    action: 'invitation.created',
    description: `Invited ${normalizedEmail} as ${role}`,
  });

  return {
    invitation,
    inviteToken: rawToken,
  };
};

export const listWorkspaceInvitations = async (workspaceId) => {
  return Invitation.find({
    workspaceId,
    acceptedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 });
};

export const revokeInvitation = async ({ workspaceId, invitationId }) => {
  const deleted = await Invitation.findOneAndDelete({
    _id: invitationId,
    workspaceId,
    acceptedAt: null,
  });
  if (!deleted) {
    throw new ApiError(404, 'Pending invitation not found', 'NOT_FOUND');
  }
};

export const previewInvitation = async (rawToken) => {
  const tokenHash = hashToken(rawToken);
  const invitation = await Invitation.findOne({ tokenHash })
    .populate('workspaceId', 'name slug description')
    .populate('invitedBy', 'name email');

  if (!invitation) {
    throw new ApiError(404, 'Invitation not found or invalid', 'NOT_FOUND');
  }

  if (invitation.acceptedAt) {
    throw new ApiError(409, 'This invitation has already been accepted', 'CONFLICT');
  }

  if (invitation.expiresAt < new Date()) {
    throw new ApiError(400, 'This invitation has expired', 'INVITATION_EXPIRED');
  }

  return invitation;
};

export const acceptInvitation = async ({ rawToken, user }) => {
  const tokenHash = hashToken(rawToken);
  const invitation = await Invitation.findOne({ tokenHash }).populate('workspaceId');

  if (!invitation || !invitation.workspaceId) {
    throw new ApiError(404, 'Invitation not found or invalid', 'NOT_FOUND');
  }

  if (invitation.acceptedAt) {
    throw new ApiError(409, 'This invitation has already been accepted', 'CONFLICT');
  }

  if (invitation.expiresAt < new Date()) {
    throw new ApiError(400, 'This invitation has expired', 'INVITATION_EXPIRED');
  }

  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    throw new ApiError(
      403,
      `This invitation was issued for ${invitation.email}`,
      'EMAIL_MISMATCH'
    );
  }

  const existingMembership = await Membership.findOne({
    workspaceId: invitation.workspaceId._id,
    userId: user._id,
  });

  if (existingMembership) {
    throw new ApiError(409, 'You are already a member of this workspace', 'CONFLICT');
  }

  const membership = await Membership.create({
    workspaceId: invitation.workspaceId._id,
    userId: user._id,
    role: invitation.role,
  });

  invitation.acceptedAt = new Date();
  await invitation.save();

  await recordActivity({
    workspaceId: invitation.workspaceId._id,
    actorId: user._id,
    action: 'member.joined',
    description: `${user.name} joined workspace as ${invitation.role}`,
  });

  return {
    workspace: invitation.workspaceId,
    membership,
  };
};

export const listMyPendingInvitations = async (email) => {
  return Invitation.find({
    email: email.toLowerCase(),
    acceptedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .populate('workspaceId', 'name slug description logo')
    .populate('invitedBy', 'name email')
    .sort({ createdAt: -1 });
};

export const acceptInvitationById = async ({ invitationId, user }) => {
  const invitation = await Invitation.findById(invitationId).populate('workspaceId');
  if (!invitation || !invitation.workspaceId) {
    throw new ApiError(404, 'Invitation not found', 'NOT_FOUND');
  }
  if (invitation.acceptedAt) {
    throw new ApiError(409, 'This invitation has already been accepted', 'CONFLICT');
  }
  if (invitation.expiresAt < new Date()) {
    throw new ApiError(400, 'This invitation has expired', 'INVITATION_EXPIRED');
  }
  if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
    throw new ApiError(403, `This invitation was issued for ${invitation.email}`, 'EMAIL_MISMATCH');
  }

  const existingMembership = await Membership.findOne({
    workspaceId: invitation.workspaceId._id,
    userId: user._id,
  });
  if (existingMembership) {
    throw new ApiError(409, 'You are already a member of this workspace', 'CONFLICT');
  }

  const membership = await Membership.create({
    workspaceId: invitation.workspaceId._id,
    userId: user._id,
    role: invitation.role,
  });

  invitation.acceptedAt = new Date();
  await invitation.save();

  await recordActivity({
    workspaceId: invitation.workspaceId._id,
    actorId: user._id,
    action: 'member.joined',
    description: `${user.name} joined workspace as ${invitation.role}`,
  });

  return {
    workspace: invitation.workspaceId,
    membership,
  };
};
