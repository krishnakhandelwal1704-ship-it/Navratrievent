const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../app');
const db = require('../db');

describe('Auth endpoints', () => {
  beforeEach(() => {
    db.exec('DELETE FROM checkins; DELETE FROM habits; DELETE FROM users;');
  });

  test('POST /auth/register creates user (201) and hashes password', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'Test@Example.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.email).toBe('test@example.com');
    expect(res.body.password).toBeUndefined();

    const row = db
      .prepare('SELECT password_hash FROM users WHERE email = ?')
      .get('test@example.com');
    expect(row.password_hash).not.toBe('password123');
    expect(row.password_hash.startsWith('$2')).toBe(true);
  });

  test('POST /auth/register returns 422 with fields for invalid email or short password', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'not-an-email',
      password: '123',
    });

    expect(res.statusCode).toBe(422);
    expect(res.body.error).toBeDefined();
    expect(res.body.fields).toHaveProperty('email');
    expect(res.body.fields).toHaveProperty('password');
  });

  test('POST /auth/register returns 409 for duplicate email', async () => {
    await request(app).post('/auth/register').send({
      email: 'dup@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/auth/register').send({
      email: 'dup@example.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({ error: 'Email already registered' });
  });

  test('POST /auth/login returns 200 and JWT containing only userId (plus exp/iat)', async () => {
    const regRes = await request(app).post('/auth/register').send({
      email: 'login@example.com',
      password: 'password123',
    });

    const res = await request(app).post('/auth/login').send({
      email: 'login@example.com',
      password: 'password123',
    });

    expect(res.statusCode).toBe(200);
    expect(typeof res.body.token).toBe('string');

    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    expect(decoded.userId).toBe(regRes.body.id);
    expect(decoded.email).toBeUndefined();
    expect(decoded.password).toBeUndefined();
  });

  test('POST /auth/login returns same 401 message for wrong email and wrong password', async () => {
    await request(app).post('/auth/register').send({
      email: 'real@example.com',
      password: 'password123',
    });

    const wrongEmailRes = await request(app).post('/auth/login').send({
      email: 'wrong@example.com',
      password: 'password123',
    });

    const wrongPassRes = await request(app).post('/auth/login').send({
      email: 'real@example.com',
      password: 'wrongpassword',
    });

    expect(wrongEmailRes.statusCode).toBe(401);
    expect(wrongPassRes.statusCode).toBe(401);
    expect(wrongEmailRes.body).toEqual(wrongPassRes.body);
  });
});
