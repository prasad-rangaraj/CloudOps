import request from 'supertest';
import app from '../src/app.js';

describe('Authentication API', () => {
  it('registers a new user with valid data and hides password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Prasad Rangaraj',
      email: 'prasad@example.com',
      password: 'Password123!',
      jobTitle: 'Backend Engineer',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('prasad@example.com');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('returns 409 conflict when registering a duplicate email', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'User One',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const res = await request(app).post('/api/auth/register').send({
      name: 'User Two',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('CONFLICT');
  });

  it('returns 401 when logging in with an incorrect password', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'Arun Kumar',
      email: 'arun@example.com',
      password: 'CorrectPassword123!',
    });

    const res = await request(app).post('/api/auth/login').send({
      email: 'arun@example.com',
      password: 'WrongPassword!',
    });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns current authenticated user on GET /api/auth/me and blocks unauthenticated requests', async () => {
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Meera Iyer',
      email: 'meera@example.com',
      password: 'Password123!',
    });

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);

    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('meera@example.com');
  });
});
