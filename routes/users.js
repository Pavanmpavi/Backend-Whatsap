const express = require('express');
const router = express.Router();
const db = require('../config/database');

// Create or get user by WhatsApp number
router.post('/whatsapp', async (req, res) => {
  try {
    const { whatsapp_msisdn, display_name } = req.body;

    // Check if user exists
    const existingUser = await db.query(
      'SELECT * FROM users WHERE whatsapp_msisdn = $1',
      [whatsapp_msisdn]
    );

    if (existingUser.rows.length > 0) {
      // Update last seen
      await db.query(
        'UPDATE users SET last_seen_at = CURRENT_TIMESTAMP WHERE whatsapp_msisdn = $1',
        [whatsapp_msisdn]
      );
      return res.json(existingUser.rows[0]);
    }

    // Create new user
    const result = await db.query(
      'INSERT INTO users (whatsapp_msisdn, display_name) VALUES ($1, $2) RETURNING *',
      [whatsapp_msisdn, display_name || `User-${whatsapp_msisdn}`]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user session context
router.post('/:userId/session', async (req, res) => {
  try {
    const { userId } = req.params;
    const { last_message, context_json } = req.body;

    const result = await db.query(
      `INSERT INTO sessions (user_id, last_message, context_json) 
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id) 
       DO UPDATE SET last_message = $2, context_json = $3, updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [userId, last_message, context_json]
    );

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user session
router.get('/:userId/session', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await db.query(
      'SELECT * FROM sessions WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;