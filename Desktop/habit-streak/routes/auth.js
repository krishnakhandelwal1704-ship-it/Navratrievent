const express = require('express');
const { registerUser, loginUser } = require('../services/authService');

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const user = await registerUser(req.body);
    return res.status(201).json({
      id: user.id,
      email: user.email,
    });
  } catch (err) {
    if (err.statusCode === 422) {
      return res.status(422).json({
        error: err.message,
        fields: err.fields,
      });
    }
    if (err.statusCode === 409) {
      return res.status(409).json({
        error: err.message,
      });
    }
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

router.post('/login', async (req, res) => {
  try {
    const result = await loginUser(req.body);
    return res.status(200).json(result);
  } catch (err) {
    if (err.statusCode === 422) {
      return res.status(422).json({
        error: err.message,
        fields: err.fields,
      });
    }
    if (err.statusCode === 401) {
      return res.status(401).json({
        error: err.message,
      });
    }
    return res.status(500).json({
      error: 'Internal server error',
    });
  }
});

module.exports = router;
