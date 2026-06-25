const express = require('express');
const db = require('../db');

const router = express.Router();

/**
 * SEND MESSAGE
 */
router.post('/', async (req, res) => {
  try {
    const { conversationId, senderId, message } = req.body;

    const result = await db.query(
      `INSERT INTO messages (conversation_id, sender_id, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [conversationId, senderId, message]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET MESSAGES (CHAT HISTORY)
 */
router.get('/:conversationId', async (req, res) => {
  try {
    const { conversationId } = req.params;

    const result = await db.query(
      `SELECT * FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [conversationId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;