# HabitStreak REST API

A layered Node.js REST API for tracking daily habits, logging check-ins, and computing current and longest streaks using SQLite (better-sqlite3).

## Tech Stack
- Node.js (v22 LTS), Express
- SQLite via better-sqlite3 (raw parameterized SQL, foreign keys enabled, cascade deletes)
- Auth & Security: bcryptjs (10 salt rounds), jsonwebtoken (1-day JWTs)
- Validation: zod
- Testing: jest + supertest

## Setup & Run
1. Install dependencies: npm install
2. Copy env file: cp .env.example .env
3. Start dev server: npm run dev
4. Run tests: npm test

## API Endpoints
- GET /health -> 200
- POST /auth/register -> 201 | 409 | 422
- POST /auth/login -> 200 | 401 | 422
- POST /habits -> 201 | 401 | 422
- GET /habits -> 200 | 401
- DELETE /habits/:id -> 204 | 401 | 403 | 404
- POST /habits/:id/checkin -> 201 | 401 | 403 | 404 | 409
- GET /habits/:id/checkins -> 200 | 401 | 403 | 404
- GET /habits/:id/summary -> 200 | 401 | 403 | 404
