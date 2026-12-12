import request from 'supertest';
import app from '../src/app.js';

describe('End-to-End Multi-User Incident Collaboration Workflow', () => {
  it('completes the full multi-user lifecycle from workspace creation to resolution & notifications', async () => {
    // 1. Register User A
    const regA = await request(app).post('/api/auth/register').send({
      name: 'User A',
      email: 'user.a@cloudops.dev',
      password: 'Password123!',
    });
    expect(regA.status).toBe(201);
    const tokenA = regA.body.data.token;

    // 2. Create a workspace
    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ name: 'Production Operations', description: 'Main cloud ops workspace' });
    expect(wsRes.status).toBe(201);
    const workspaceId = wsRes.body.data.workspace._id;

    // 3. Invite User B as engineer
    const invRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/invitations`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ email: 'user.b@cloudops.dev', role: 'engineer' });
    expect(invRes.status).toBe(201);
    const inviteToken = invRes.body.data.inviteToken;

    // 4. User B registers and accepts the invitation
    const regB = await request(app).post('/api/auth/register').send({
      name: 'User B',
      email: 'user.b@cloudops.dev',
      password: 'Password123!',
    });
    expect(regB.status).toBe(201);
    const tokenB = regB.body.data.token;
    const userBId = regB.body.data.user._id;

    const acceptRes = await request(app)
      .post('/api/invitations/accept')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ token: inviteToken });
    expect(acceptRes.status).toBe(200);
    expect(acceptRes.body.data.membership.role).toBe('engineer');

    // 5. User A creates an incident
    const createIncRes = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        title: 'API response failure',
        description: 'Payment microservice returning HTTP 500.',
        category: 'backend',
        priority: 'critical',
        environment: 'production',
      });
    expect(createIncRes.status).toBe(201);
    const incidentId = createIncRes.body.data.incident._id;

    // 6. User A assigns it to User B
    const assignRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ assigneeId: userBId });
    expect(assignRes.status).toBe(200);
    expect(assignRes.body.data.incident.assigneeId._id).toBe(userBId);

    // 7. User B receives a notification
    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBeGreaterThanOrEqual(1);
    expect(
      notifRes.body.data.notifications.some((n) => n.type === 'incident_assigned')
    ).toBe(true);

    // 8. User B adds a comment
    const commentRes = await request(app)
      .post(`/api/incidents/${incidentId}/comments`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ content: 'Investigating connection pool exhaustion in production logs.' });
    expect(commentRes.status).toBe(201);

    // 9. User B updates the incident to In Progress
    const inProgRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ status: 'in_progress' });
    expect(inProgRes.status).toBe(200);
    expect(inProgRes.body.data.incident.status).toBe('in_progress');

    // 10. User B resolves it with resolution summary
    const resolveRes = await request(app)
      .patch(`/api/incidents/${incidentId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({
        status: 'resolved',
        resolution: 'Increased DB connection pool size and restarted stalled pods.',
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.incident.status).toBe('resolved');
    expect(resolveRes.body.data.incident.resolvedAt).toBeTruthy();

    // 11. User A sees the updated incident, comments, activity history, and analytics
    const [detailA, activitiesA, analyticsA] = await Promise.all([
      request(app)
        .get(`/api/incidents/${incidentId}`)
        .set('Authorization', `Bearer ${tokenA}`),
      request(app)
        .get(`/api/incidents/${incidentId}/activities`)
        .set('Authorization', `Bearer ${tokenA}`),
      request(app)
        .get(`/api/workspaces/${workspaceId}/analytics`)
        .set('Authorization', `Bearer ${tokenA}`),
    ]);

    expect(detailA.status).toBe(200);
    expect(detailA.body.data.incident.status).toBe('resolved');
    expect(activitiesA.body.data.activities.length).toBeGreaterThanOrEqual(4);
    expect(analyticsA.body.data.kpis.totalIncidents).toBe(1);
    expect(analyticsA.body.data.kpis.resolvedIncidents).toBe(1);
  });
});
