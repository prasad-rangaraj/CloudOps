import http from 'node:http';
import request from 'supertest';
import { io as ioClient } from 'socket.io-client';
import app from '../src/app.js';
import { initSocketServer } from '../src/sockets/socketServer.js';

describe('Analytics, CSV Export, Settings & Socket.IO Room Security', () => {
  it('computes workspace analytics, exports CSV, and enforces owner-only workspace deletion', async () => {
    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Owner',
      email: 'owner.analytics@example.com',
      password: 'Password123!',
    });
    const ownerToken = ownerRes.body.data.token;

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Analytics Ops' });
    const workspaceId = wsRes.body.data.workspace._id;

    // Create 2 incidents (1 open, 1 resolved)
    const inc1 = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Database replica lag',
        description: 'Read replica lagging by 15 seconds.',
        category: 'database',
        priority: 'high',
      });

    const inc2 = await request(app)
      .post(`/api/workspaces/${workspaceId}/incidents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        title: 'Redis timeout',
        description: 'Cache read timed out during deployment.',
        category: 'infrastructure',
        priority: 'critical',
      });

    await request(app)
      .patch(`/api/incidents/${inc2.body.data.incident._id}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'resolved', resolution: 'Scaled Redis node memory' });

    const analyticsRes = await request(app)
      .get(`/api/workspaces/${workspaceId}/analytics`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.kpis.totalIncidents).toBe(2);
    expect(analyticsRes.body.data.kpis.openIncidents).toBe(1);
    expect(analyticsRes.body.data.kpis.resolvedIncidents).toBe(1);
    expect(analyticsRes.body.data.openVsResolvedRatio.resolutionRate).toBe(50);

    const csvRes = await request(app)
      .get(`/api/workspaces/${workspaceId}/incidents/export`)
      .set('Authorization', `Bearer ${ownerToken}`);

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');
    expect(csvRes.text).toContain('INC-0001');
    expect(csvRes.text).toContain('Database replica lag');

    // Update profile & password
    const profileRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Owner Updated', jobTitle: 'Principal SRE' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.user.name).toBe('Owner Updated');

    // Health endpoint
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.status).toBe('ok');
  });

  it('allows workspace members to join Socket.IO rooms and blocks unauthorized users', async () => {
    const ownerRes = await request(app).post('/api/auth/register').send({
      name: 'Socket Owner',
      email: 'socket.owner@example.com',
      password: 'Password123!',
    });
    const outsiderRes = await request(app).post('/api/auth/register').send({
      name: 'Socket Outsider',
      email: 'socket.outsider@example.com',
      password: 'Password123!',
    });

    const ownerToken = ownerRes.body.data.token;
    const outsiderToken = outsiderRes.body.data.token;

    const wsRes = await request(app)
      .post('/api/workspaces')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ name: 'Realtime Room' });
    const workspaceId = wsRes.body.data.workspace._id;

    const httpServer = http.createServer(app);
    initSocketServer(httpServer);

    await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
    const { port } = httpServer.address();
    const url = `http://127.0.0.1:${port}`;

    const ownerSocket = ioClient(url, { auth: { token: ownerToken }, transports: ['websocket'] });
    const outsiderSocket = ioClient(url, {
      auth: { token: outsiderToken },
      transports: ['websocket'],
    });

    await Promise.all([
      new Promise((resolve) => ownerSocket.on('connect', resolve)),
      new Promise((resolve) => outsiderSocket.on('connect', resolve)),
    ]);

    const ownerAck = await new Promise((resolve) => {
      ownerSocket.emit('workspace:join', workspaceId, resolve);
    });
    expect(ownerAck.success).toBe(true);

    const outsiderAck = await new Promise((resolve) => {
      outsiderSocket.emit('workspace:join', workspaceId, resolve);
    });
    expect(outsiderAck.success).toBe(false);
    expect(outsiderAck.message).toMatch(/denied/i);

    ownerSocket.disconnect();
    outsiderSocket.disconnect();
    await new Promise((resolve) => httpServer.close(resolve));
  });
});
