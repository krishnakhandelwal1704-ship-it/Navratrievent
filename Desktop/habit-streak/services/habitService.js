const { z } = require('zod');
const db = require('../db');

const createHabitSchema = z.object({
  title: z
    .string({
      required_error: 'Title is required',
      invalid_type_error: 'Title must be a string',
    })
    .trim()
    .min(1, 'Title must be between 1 and 100 characters')
    .max(100, 'Title must be between 1 and 100 characters'),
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

function createHabit(userId, input) {
  const parsed = createHabitSchema.safeParse(input);
  if (!parsed.success) {
    const err = new Error('Validation failed');
    err.statusCode = 422;
    err.fields = formatZodFields(parsed.error);
    throw err;
  }

  const title = parsed.data.title;

  const result = db
    .prepare('INSERT INTO habits (user_id, title) VALUES (?, ?)')
    .run(userId, title);

  return db
    .prepare('SELECT id, user_id, title, created_at FROM habits WHERE id = ?')
    .get(Number(result.lastInsertRowid));
}

function listHabits(userId) {
  return db
    .prepare(
      'SELECT id, user_id, title, created_at FROM habits WHERE user_id = ? ORDER BY id ASC'
    )
    .all(userId);
}

function deleteHabit(userId, habitId) {
  const numericId = Number(habitId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Habit not found');
    err.statusCode = 404;
    throw err;
  }

  const habit = db
    .prepare('SELECT id, user_id FROM habits WHERE id = ?')
    .get(numericId);

  if (!habit) {
    const err = new Error('Habit not found');
    err.statusCode = 404;
    throw err;
  }

  if (habit.user_id !== userId) {
    const err = new Error('Forbidden: habit belongs to another user');
    err.statusCode = 403;
    throw err;
  }

  db.prepare('DELETE FROM habits WHERE id = ?').run(numericId);
}

module.exports = {
  createHabit,
  listHabits,
  deleteHabit,
};
