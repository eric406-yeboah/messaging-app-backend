const express = require('express');
const db = require('../db');

const router = express.Router();

/**
 * CREATE conversation (2 users)
 */
router.post('/', async (req, res) => {
  try {
    const { user1, user2 } = req.body;

    const convo = await db.query(
      'INSERT INTO conversations DEFAULT VALUES RETURNING *'
    );

    const conversationId = convo.rows[0].id;

    await db.query(
      'INSERT INTO conversation_members (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
      [conversationId, user1, user2]
    );

    res.json({ conversationId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

/**
 * GET user conversations
 */
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await db.query(
      `SELECT c.id
       FROM conversations c
       JOIN conversation_members cm ON c.id = cm.conversation_id
       WHERE cm.user_id = $1`,
      [userId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;