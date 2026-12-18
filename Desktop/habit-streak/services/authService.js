const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const db = require('../db');

const SALT_ROUNDS = 10;

const registerSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

function formatZodFields(zodError) {
  const fields = {};
  for (const issue of zodError.issues) {
    const key = issue.path[0] || 'body';
    if (!fields[key]) {
      fields[key] = issue.message;
    }
  }
  return fields;
}

async function registerUser(input) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    const err = new Error('Validation failed');
    err.statusCode = 422;
    err.fields = formatZodFields(parsed.error);
    throw err;
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) {
    const err = new Error('Email already registered');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = db
    .prepare('INSERT INTO users (email, password_hash) VALUES (?, ?)')
    .run(email, passwordHash);

  return {
    id: Number(result.lastInsertRowid),
    email,
  };
}

async function loginUser(input) {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    const err = new Error('Validation failed');
    err.statusCode = 422;
    err.fields = formatZodFields(parsed.error);
    throw err;
  }

  const email = parsed.data.email.toLowerCase();
  const password = parsed.data.password;

  const user = db
    .prepare('SELECT id, email, password_hash FROM users WHERE email = ?')
    .get(email);

  const invalidCredentialsError = new Error('Invalid email or password');
  invalidCredentialsError.statusCode = 401;

  if (!user) {
    throw invalidCredentialsError;
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw invalidCredentialsError;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('JWT_SECRET is not configured');
    err.statusCode = 500;
    throw err;
  }

  const token = jwt.sign({ userId: user.id }, secret, { expiresIn: '1d' });

  return { token };
}

module.exports = {
  registerUser,
  loginUser,
};
