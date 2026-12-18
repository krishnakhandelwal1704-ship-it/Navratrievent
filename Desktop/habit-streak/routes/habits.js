const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const {
  createHabit,
  listHabits,
  deleteHabit,
} = require('../services/habitService');
const {
  checkinHabit,
  listCheckins,
  getHabitSummary,
} = require('../services/checkinService');

const router = express.Router();

router.use(requireAuth);

router.post('/', (req, res) => {
  try {
    const habit = createHabit(req.userId, req.body);
    return res.status(201).json(habit);
  } catch (err) {
    if (err.statusCode === 422) {
      return res.status(422).json({
        error: err.message,
        fields: err.fields,
      });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/', (req, res) => {
  try {
    const habits = listHabits(req.userId);
    return res.status(200).json(habits);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', (req, res) => {
  try {
    deleteHabit(req.userId, req.params.id);
    return res.status(204).send();
  } catch (err) {
    if (err.statusCode === 403 || err.statusCode === 404) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/checkin', (req, res) => {
  try {
    const checkin = checkinHabit(req.userId, req.params.id);
    return res.status(201).json(checkin);
  } catch (err) {
    if (err.statusCode === 403 || err.statusCode === 404 || err.statusCode === 409) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/checkins', (req, res) => {
  try {
    const dates = listCheckins(req.userId, req.params.id);
    return res.status(200).json({ dates });
  } catch (err) {
    if (err.statusCode === 403 || err.statusCode === 404) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id/summary', (req, res) => {
  try {
    const summary = getHabitSummary(req.userId, req.params.id);
    return res.status(200).json(summary);
  } catch (err) {
    if (err.statusCode === 403 || err.statusCode === 404) {
      return res.status(err.statusCode).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
