const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function registerAndLogin(email, password = 'password123') {
  await request(app).post('/auth/register').send({ email, password });
  const res = await request(app).post('/auth/login').send({ email, password });
  return res.body.token;
}

describe('Check-ins and Summary endpoints', () => {
  beforeEach(() => {
    db.exec('DELETE FROM checkins; DELETE FROM habits; DELETE FROM users;');
  });

  test('POST /habits/:id/checkin returns 201 first time and 409 second time same day', async () => {
    const token = await registerAndLogin('checkin@example.com');
    const habitRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Code 1 hour' });

    const habitId = habitRes.body.id;

    const firstRes = await request(app)
      .post(`/habits/${habitId}/checkin`)
      .set('Authorization', `Bearer ${token}`);
    expect(firstRes.statusCode).toBe(201);
    expect(firstRes.body.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    const secondRes = await request(app)
      .post(`/habits/${habitId}/checkin`)
      .set('Authorization', `Bearer ${token}`);
    expect(secondRes.statusCode).toBe(409);
    expect(secondRes.body).toEqual({ error: 'Already checked in today' });
  });

  test('GET /habits/:id/checkins and GET /habits/:id/summary return expected data', async () => {
    const token = await registerAndLogin('summary@example.com');
    const habitRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Read book' });

    const habitId = habitRes.body.id;
    const todayIso = new Date().toISOString().slice(0, 10);
    const yesterdayIso = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    db.prepare('INSERT INTO checkins (habit_id, date) VALUES (?, ?)').run(
      habitId,
      yesterdayIso
    );
    db.prepare('INSERT INTO checkins (habit_id, date) VALUES (?, ?)').run(
      habitId,
      todayIso
    );

    const checkinsRes = await request(app)
      .get(`/habits/${habitId}/checkins`)
      .set('Authorization', `Bearer ${token}`);
    expect(checkinsRes.statusCode).toBe(200);
    expect(checkinsRes.body.dates).toEqual([yesterdayIso, todayIso]);

    const summaryRes = await request(app)
      .get(`/habits/${habitId}/summary`)
      .set('Authorization', `Bearer ${token}`);
    expect(summaryRes.statusCode).toBe(200);
    expect(summaryRes.body).toEqual({
      currentStreak: 2,
      longestStreak: 2,
      totalCheckins: 2,
    });
  });

  test('returns 403 for another user and 404 for unknown habit', async () => {
    const tokenA = await registerAndLogin('usera@example.com');
    const tokenB = await registerAndLogin('userb@example.com');

    const habitRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Workout' });

    const habitId = habitRes.body.id;

    const forbidden = await request(app)
      .post(`/habits/${habitId}/checkin`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbidden.statusCode).toBe(403);

    const missing = await request(app)
      .get('/habits/999999/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(missing.statusCode).toBe(404);
  });
});
