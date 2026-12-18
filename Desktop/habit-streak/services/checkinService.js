const db = require('../db');
const { computeStreaks } = require('./streakService');

function getServerTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function getOwnedHabitOrThrow(userId, habitId) {
  const numericId = Number(habitId);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    const err = new Error('Habit not found');
    err.statusCode = 404;
    throw err;
  }

  const habit = db
    .prepare('SELECT id, user_id, title FROM habits WHERE id = ?')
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

  return habit;
}

function checkinHabit(userId, habitId) {
  const habit = getOwnedHabitOrThrow(userId, habitId);
  const today = getServerTodayDate();

  const already = db
    .prepare('SELECT id, habit_id, date, created_at FROM checkins WHERE habit_id = ? AND date = ?')
    .get(habit.id, today);

  if (already) {
    const err = new Error('Already checked in today');
    err.statusCode = 409;
    throw err;
  }

  try {
    const result = db
      .prepare('INSERT INTO checkins (habit_id, date) VALUES (?, ?)')
      .run(habit.id, today);

    return db
      .prepare('SELECT id, habit_id, date, created_at FROM checkins WHERE id = ?')
      .get(Number(result.lastInsertRowid));
  } catch (err) {
    if (err && err.code && err.code.startsWith('SQLITE_CONSTRAINT')) {
      const conflictErr = new Error('Already checked in today');
      conflictErr.statusCode = 409;
      throw conflictErr;
    }
    throw err;
  }
}

function listCheckins(userId, habitId) {
  const habit = getOwnedHabitOrThrow(userId, habitId);

  const rows = db
    .prepare('SELECT date FROM checkins WHERE habit_id = ? ORDER BY date ASC')
    .all(habit.id);

  return rows.map((row) => row.date);
}

function getHabitSummary(userId, habitId) {
  const habit = getOwnedHabitOrThrow(userId, habitId);

  const rows = db
    .prepare('SELECT date FROM checkins WHERE habit_id = ? ORDER BY date ASC')
    .all(habit.id);

  const dates = rows.map((row) => row.date);
  const today = getServerTodayDate();
  const { currentStreak, longestStreak } = computeStreaks(dates, today);

  return {
    currentStreak,
    longestStreak,
    totalCheckins: dates.length,
  };
}

module.exports = {
  checkinHabit,
  listCheckins,
  getHabitSummary,
};
