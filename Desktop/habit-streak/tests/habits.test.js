const request = require('supertest');
const app = require('../app');
const db = require('../db');

async function registerAndLogin(email, password = 'password123') {
  await request(app).post('/auth/register').send({ email, password });
  const res = await request(app).post('/auth/login').send({ email, password });
  return res.body.token;
}

describe('Habits endpoints', () => {
  beforeEach(() => {
    db.exec('DELETE FROM checkins; DELETE FROM habits; DELETE FROM users;');
  });

  test('POST /habits creates habit (201) with trimmed title', async () => {
    const token = await registerAndLogin('u1@example.com');

    const res = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '   Drink 3L water   ' });

    expect(res.statusCode).toBe(201);
    expect(res.body.title).toBe('Drink 3L water');
  });

  test('POST /habits returns 422 with fields for empty or >100 char title', async () => {
    const token = await registerAndLogin('u1@example.com');

    const emptyRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: '    ' });

    expect(emptyRes.statusCode).toBe(422);
    expect(emptyRes.body.error).toBeDefined();
    expect(emptyRes.body.fields).toHaveProperty('title');

    const longRes = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'a'.repeat(101) });

    expect(longRes.statusCode).toBe(422);
    expect(longRes.body.fields).toHaveProperty('title');
  });

  test('GET /habits returns only logged-in user habits (200)', async () => {
    const tokenA = await registerAndLogin('a@example.com');
    const tokenB = await registerAndLogin('b@example.com');

    await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Read 20 pages' });

    await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: 'Run 5km' });

    const resA = await request(app)
      .get('/habits')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(resA.statusCode).toBe(200);
    expect(resA.body).toHaveLength(1);
    expect(resA.body[0].title).toBe('Read 20 pages');
  });

  test('DELETE /habits/:id returns 403 for another user, 404 when missing, and 204 + cascades checkins for owner', async () => {
    const tokenA = await registerAndLogin('owner@example.com');
    const tokenB = await registerAndLogin('other@example.com');

    const created = await request(app)
      .post('/habits')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: 'Meditate' });

    const habitId = created.body.id;

    db.prepare('INSERT INTO checkins (habit_id, date) VALUES (?, ?)').run(
      habitId,
      '2026-12-03'
    );

    const forbiddenRes = await request(app)
      .delete(`/habits/${habitId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(forbiddenRes.statusCode).toBe(403);

    const delRes = await request(app)
      .delete(`/habits/${habitId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(delRes.statusCode).toBe(204);

    const remainingCheckins = db
      .prepare('SELECT id FROM checkins WHERE habit_id = ?')
      .all(habitId);
    expect(remainingCheckins).toHaveLength(0);

    const notFoundRes = await request(app)
      .delete(`/habits/${habitId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(notFoundRes.statusCode).toBe(404);
  });
});
