import request from 'supertest';
import app from '../src/app.js';
import Invitation from '../src/models/Invitation.js';
import Workspace from '../src/models/Workspace.js';

/**
 * Edge cases that had no coverage:
 *  1. Expired invitation tokens (preview / accept / accept-by-id / /mine filtering)
 *  2. Viewer comments blocked when workspace.settings.allowViewersComment === false
 *     (and allowed again when re-enabled — control case)
 *
 * Invitations are created with a 7-day TTL (INVITE_TTL_DAYS in invitationService)
 * and there is no Mongo TTL index, so the application-level `expiresAt` guard in
 * invitationService is the only thing stopping an old invite link from granting
 * access forever. Expiry is simulated by backdating `expiresAt` directly on the
 * model, since the API exposes no expiry knob.
 */

const register = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  expect(res.status).toBe(201);
  return { user: res.body.data.user, token: res.body.data.token };
};

const createWorkspace = async (token, name = 'Edge Case WS') => {
  const res = await request(app)
    .post('/api/workspaces')
    .set('Authorization', `Bearer ${token}`)
    .send({ name });
  expect(res.status).toBe(201);
  return res.body.data.workspace._id;
};

const invite = async (ownerToken, workspaceId, email, role = 'viewer') => {
  const res = await request(app)
    .post(`/api/workspaces/${workspaceId}/invitations`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ email, role });
  expect(res.status).toBe(201);
  return { inviteToken: res.body.data.inviteToken, invitation: res.body.data.invitation };
};

const acceptByToken = (token, rawToken) =>
  request(app)
    .post('/api/invitations/accept')
    .set('Authorization', `Bearer ${token}`)
    .send({ token: rawToken });

const backdateInvitation = async (invitationId, daysAgo = 1) => {
  const past = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  await Invitation.findByIdAndUpdate(invitationId, { expiresAt: past });
};

describe('Expired invitation tokens', () => {
  it('rejects preview, accept, and accept-by-id for an expired invitation, and hides it from /mine', async () => {
    const owner = await register('Expiry Owner', 'expiry-owner@example.com');
    const invitee = await register('Expiry Invitee', 'expiry-invitee@example.com');
    const workspaceId = await createWorkspace(owner.token);

    const { inviteToken, invitation } = await invite(
      owner.token,
      workspaceId,
      'expiry-invitee@example.com',
      'engineer'
    );

    // Control: while valid, preview (unauthenticated by design) succeeds.
    const previewOk = await request(app).get(`/api/invitations/preview/${inviteToken}`);
    expect(previewOk.status).toBe(200);

    // Simulate the 7-day TTL elapsing.
    await backdateInvitation(invitation._id);

    // Preview must refuse an expired token.
    const previewExpired = await request(app).get(`/api/invitations/preview/${inviteToken}`);
    expect(previewExpired.status).toBe(400);
    expect(previewExpired.body.errorCode).toBe('INVITATION_EXPIRED');

    // Accept-by-token must refuse it too — no membership is granted.
    const acceptExpired = await acceptByToken(invitee.token, inviteToken);
    expect(acceptExpired.status).toBe(400);
    expect(acceptExpired.body.errorCode).toBe('INVITATION_EXPIRED');

    // Accept-by-id (from the "my invitations" list) must refuse it as well.
    const acceptByIdExpired = await request(app)
      .post(`/api/invitations/${invitation._id}/accept`)
      .set('Authorization', `Bearer ${invitee.token}`);
    expect(acceptByIdExpired.status).toBe(400);
    expect(acceptByIdExpired.body.errorCode).toBe('INVITATION_EXPIRED');

    // The invitee must NOT have become a member through any of these attempts.
    const wsAccess = await request(app)
      .get(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${invitee.token}`);
    expect(wsAccess.status).toBe(403);

    // Expired invitations are filtered out of the invitee's pending list.
    const mine = await request(app)
      .get('/api/invitations/mine')
      .set('Authorization', `Bearer ${invitee.token}`);
    expect(mine.status).toBe(200);
    expect(mine.body.data.invitations).toHaveLength(0);
  });
});

describe('Viewer comments gated by workspace setting allowViewersComment', () => {
  it('blocks a viewer comment with 403 when disabled, and allows it (201) when the default (enabled) setting is in effect', async () => {
    const owner = await register('Comment Owner', 'comment-owner@example.com');
    const viewer = await register('Comment Viewer', 'comment-viewer@example.com');
    const workspaceId = await createWorkspace(owner.token);

    // Owner creates an incident viewers can see.
    const inc = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({
        title: 'Viewer comment gating',
        description: 'Incident used to exercise allowViewersComment.',
        category: 'backend',
        priority: 'medium',
      });
    expect(inc.status).toBe(201);
    const incidentId = inc.body.data.incident._id;

    // Viewer joins the workspace.
    const { inviteToken } = await invite(
      owner.token,
      workspaceId,
      'comment-viewer@example.com',
      'viewer'
    );
    const joined = await acceptByToken(viewer.token, inviteToken);
    expect(joined.status).toBe(200);

    // Control: default settings allow viewer comments.
    const allowed = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .send({ content: 'First comment while viewer commenting is enabled.' });
    expect(allowed.status).toBe(201);

    // Owner disables viewer commenting via workspace settings.
    const patch = await request(app)
      .patch(`/api/workspaces/${workspaceId}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ settings: { allowViewersComment: false } });
    expect(patch.status).toBe(200);

    // Sanity: the setting really persisted (guards against a silent no-op patch).
    const ws = await Workspace.findById(workspaceId).lean();
    expect(ws.settings.allowViewersComment).toBe(false);

    // The same viewer comment must now be rejected with 403 FORBIDDEN.
    const blocked = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${viewer.token}`)
      .send({ content: 'This must be blocked.' });
    expect(blocked.status).toBe(403);
    expect(blocked.body.errorCode).toBe('FORBIDDEN');

    // And it must not have been persisted.
    const list = await request(app)
      .get(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${viewer.token}`);
    expect(list.status).toBe(200);
    expect(list.body.data.comments).toHaveLength(1); // only the control comment
  });
});
