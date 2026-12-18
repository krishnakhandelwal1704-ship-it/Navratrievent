const request = require('supertest');
const app = require('../app');
const db = require('../db');

describe('End-to-End HabitStreak API Flow & Error Handlers', () => {
  beforeEach(() => {
    db.exec('DELETE FROM checkins; DELETE FROM habits; DELETE FROM users;');
  });

  test('returns 404 JSON for unknown routes and 400 JSON for invalid JSON body', async () => {
    const notFoundRes = await request(app).get('/unknown-route');
    expect(notFoundRes.statusCode).toBe(404);
    expect(notFoundRes.body).toEqual({ error: 'Not found' });

    const badJsonRes = await request(app)
      .post('/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": invalid-json}');
    expect(badJsonRes.statusCode).toBe(400);
    expect(badJsonRes.body).toEqual({ error: 'Invalid JSON payload' });
  });

  test('complete user journey: register -> login -> habit -> checkin -> summary -> isolation -> delete', async () => {
    const regA = await request(app).post('/auth/register').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(regA.statusCode).toBe(201);

    const loginA = await request(app).post('/auth/login').send({
      email: 'alice@example.com',
      password: 'password123',
    });
    expect(loginA.statusCode).toBe(200);
    const tokenA = loginA.body.token;

    const unauthRes = await request(app).get('/habits');
    expect(unauthRes.statusCode).toBe(401);

    const createRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Practice DSA' });
    expect(createRes.statusCode).toBe(201);
    const habitId = createRes.body.id;

    const checkin1 = await request(app)
      .post(`/habits/${habitId}/checkin`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(checkin1.statusCode).toBe(201);

    const checkin2 = await request(app)
      .post(`/habits/${habitId}/checkin`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(checkin2.statusCode).toBe(409);

    const listCheckins = await request(app)
      .get(`/habits/${habitId}/checkins`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(listCheckins.statusCode).toBe(200);
    expect(listCheckins.body.dates).toHaveLength(1);

    const summaryRes = await request(app)
      .get(`/habits/${habitId}/summary`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(summaryRes.statusCode).toBe(200);
    expect(summaryRes.body).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      totalCheckins: 1,
    });

    await request(app).post('/auth/register').send({
      email: 'bob@example.com',
      password: 'password123',
    });
    const loginB = await request(app).post('/auth/login').send({
      email: 'bob@example.com',
      password: 'password123',
    });
    const tokenB = loginB.body.token;

    const bobSummary = await request(app)
      .get(`/habits/${habitId}/summary`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bobSummary.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/habits/${habitId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delRes.statusCode).toBe(204);

    const afterDelSummary = await request(app)
      .get(`/habits/${habitId}/summary`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterDelSummary.statusCode).toBe(404);
  });
});
