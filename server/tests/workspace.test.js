import request from 'supertest';
import app from '../src/app.js';

const registerAndLogin = async (name, email) => {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123!',
  });
  return { user: res.body.data.user, token: res.body.data.token };
};

describe('Workspace Isolation, Invitations & RBAC', () => {
  it('creates a workspace as owner and blocks non-members from accessing it', async () => {
    const userA = await registerAndLogin('User A', 'usera@example.com');
    const userB = await registerAndLogin('User B', 'userb@example.com');

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${userA.token}`)
      .send({ name: 'Alpha SRE', description: 'Production ops' });

    expect(wsRes.status).toBe(201);
    const workspaceId = wsRes.body.data.workspace._id;
    expect(wsRes.body.data.workspace.role).toBe('owner');

    // Critical security test: User B cannot access User A's workspace
    const crossRead = await request(app)
      .get(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${userB.token}`);

    expect(crossRead.status).toBe(403);

    const crossMembers = await request(app)
      .get(`/api/workspaces/${workspaceId}/members`)
      .set('Authorization', `Bearer ${userB.token}`);

    expect(crossMembers.status).toBe(403);
  });

  it('invites a member, validates token, accepts invitation, and enforces role permissions', async () => {
    const owner = await registerAndLogin('Sanjay', 'sanjay@example.com');
    const engineer = await registerAndLogin('Arun', 'arun@example.com');

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ name: 'Cloud Platform' });

    const workspaceId = wsRes.body.data.workspace._id;

    // Owner invites Arun as engineer
    const inviteRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ email: 'arun@example.com', role: 'engineer' });

    expect(inviteRes.status).toBe(201);
    const inviteToken = inviteRes.body.data.inviteToken;
    expect(inviteToken).toBeTruthy();

    // Arun accepts the invitation
    const acceptRes = await request(app)
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${engineer.token}`)
      .send({ token: inviteToken });

    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.membership.role).toBe('engineer');

    // Engineer cannot invite other members (403)
    const forbiddenInvite = await request(app)
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', `Bearer ${engineer.token}`)
      .send({ email: 'other@example.com', role: 'viewer' });

    expect(forbiddenInvite.status).toBe(403);

    // Owner promotes Arun to admin
    const promoteRes = await request(app)
      .patch(`/api/workspaces/${workspaceId}/members/${engineer.user._id}`)
      .set('Authorization', `Bearer ${owner.token}`)
      .send({ role: 'admin' });

    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.membership.role).toBe('admin');
  });
});
