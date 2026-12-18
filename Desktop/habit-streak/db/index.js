const path = require('path');
const Database = require('better-sqlite3');
require('dotenv').config();

// DB_PATH env se aayega, warna root folder mein habitstreak.db banegi
const dbFilePath = process.env.DB_PATH || path.join(__dirname, '..', 'habitstreak.db');

// SQLite DB connection open karna
const db = new Database(dbFilePath);

// Har connection par foreign keys ON karna zaroori hai (SQLite mein by default OFF hota hai)
db.pragma('foreign_keys = ON');

// Har start par safely run hone wala idempotent schema
const schemaSql = `
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS habits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS checkins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    habit_id INTEGER NOT NULL,
    date TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
    UNIQUE (habit_id, date)
  );
`;

db.exec(schemaSql);

module.exports = db;
