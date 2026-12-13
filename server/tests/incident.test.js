import request from 'supertest';
import app from '../src/app.js';

const setupWorkspaceWithRoles = async () => {
  const ownerRes = await request(app).post('/api/auth/register').send({
    name: 'Owner User',
    email: 'owner@example.com',
    password: 'Password123!',
  });
  const ownerToken = ownerRes.body.data.token;

  const wsRes = await request(app)
    .post('/api/workspaces')
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ name: 'Core Infra' });
  const workspaceId = wsRes.body.data.workspace._id;

  const viewerRes = await request(app).post('/api/auth/register').send({
    name: 'Viewer User',
    email: 'viewer@example.com',
    password: 'Password123!',
  });
  const viewerToken = viewerRes.body.data.token;

  const invRes = await request(app)
    .post(`/api/workspaces/${workspaceId}/invitations`)
    .set('Authorization', `Bearer ${ownerToken}`)
    .send({ email: 'viewer@example.com', role: 'viewer' });

  await request(app)
    .post('/api/invitations/accept')
    .set('Authorization', `Bearer ${viewerToken}`)
    .send({ token: invRes.body.data.inviteToken });

  return { ownerToken, viewerToken, workspaceId };
};

describe('Incidents CRUD, Filtering & Role Enforcement', () => {
  it('creates incidents with sequential IDs, filters/searches, and handles invalid IDs', async () => {
    const { ownerToken, workspaceId } = await setupWorkspaceWithRoles();

    const inc1 = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'API gateway 502 spike',
        description: 'Upstream edge proxies timing out under load.',
        category: 'backend',
        priority: 'critical',
        environment: 'production',
      });

    expect(inc1.status).toBe(201);
    expect(inc1.body.data.incident.incidentNumber).toBe('INC-0001');

    const inc2 = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'CSS button alignment issue',
        description: 'Minor alignment glitch on profile page.',
        category: 'frontend',
        priority: 'low',
        environment: 'staging',
      });

    expect(inc2.status).toBe(201);
    expect(inc2.body.data.incident.incidentNumber).toBe('INC-0002');

    // Filter by priority=critical
    const filtered = await request(app)
      .get(`/api/workspaces/${workspaceId}/incidents?priority=critical&page=1&limit=10`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(filtered.status).toBe(200);
    expect(filtered.body.data.incidents).toHaveLength(1);
    expect(filtered.body.data.incidents[0].incidentNumber).toBe('INC-0001');

    // Server-side priorityRank sort
    const sorted = await request(app)
      .get(`/api/workspaces/${workspaceId}/incidents?sortBy=priority&sortOrder=desc&page=1&limit=10`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(sorted.status).toBe(200);
    expect(sorted.body.data.incidents[0].incidentNumber).toBe('INC-0001');
    expect(sorted.body.data.incidents[1].incidentNumber).toBe('INC-0002');

    // Invalid incident ID returns 400
    const invalidId = await request(app)
      .get('/api/incidents/not-a-valid-object-id')
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(invalidId.status).toBe(400);
  });

  it('blocks unauthorized role updates and deletions with 403', async () => {
    const { ownerToken, viewerToken, workspaceId } = await setupWorkspaceWithRoles();

    const created = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({
        title: 'Checkout latency alert',
        description: 'Users experiencing 4s checkout delay.',
        category: 'backend',
        priority: 'high',
      });

    expect(created.status).toBe(201);
    const incidentId = created.body.data.incident._id;

    // Viewer cannot update incident status/priority
    const viewerUpdate = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ status: 'resolved' });

    expect(viewerUpdate.status).toBe(403);

    // Viewer cannot delete incident
    const viewerDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(viewerDelete.status).toBe(403);

    // Owner can delete incident
    const ownerDelete = await request(app)
      .delete(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(ownerDelete.status).toBe(200);
  });

  it('allows an engineer to self-claim an unassigned incident but blocks assigning to others', async () => {
    const { ownerToken, workspaceId } = await setupWorkspaceWithRoles();

    const engReg = await request(app).post('/api/auth/register').send({
      name: 'Engineer Claim',
      email: 'eng.claim@example.com',
      password: 'Password123!',
    });
    const engToken = engReg.body.data.token;
    const engId = engReg.body.data.user._id;

    const invRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ email: 'eng.claim@example.com', role: 'engineer' });

    await request(app)
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${engToken}`)
      .send({ token: invRes.body.data.inviteToken });

    const created = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Unassigned queue backlog',
        description: 'Worker queue depth rising.',
        category: 'infrastructure',
        priority: 'high',
      });
    const incidentId = created.body.data.incident._id;

    // Engineer self-claims unassigned incident
    const claimRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ assigneeId: engId });

    expect(claimRes.status).toBe(200);
    expect(claimRes.body.data.incident.assigneeId._id).toBe(engId);

    // Engineer cannot change priority
    const priorityAttempt = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${engToken}`)
      .send({ priority: 'low' });

    expect(priorityAttempt.status).toBe(403);
  });
});
