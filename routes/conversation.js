const express = require('express');
const db = require('../db');

const router = express.Router();

/**
 * Create a new conversation
 */
router.post('/', async (req, res) => {
  try {
    const { user1, user2 } = req.body;

    if (!user1 || !user2) {
      return res.status(400).json({
        error: 'user1 and user2 are required'
      });
    }

    // Create conversation
    const conversationResult = await db.query(
      `INSERT INTO conversations DEFAULT VALUES RETURNING *`
    );

    const conversation = conversationResult.rows[0];

    // Add both users to the conversation
    await db.query(
      `INSERT INTO conversation_members (conversation_id, user_id)
       VALUES ($1, $2), ($1, $3)`,
      [conversation.id, user1, user2]
    );

    res.status(201).json({
      message: 'Conversation created successfully',
      conversation
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Server error'
    });
  }
});

/**
 * Get all conversations for a user
 */
router.get('/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;

    const result = await db.query(
      `
      SELECT
          c.id AS conversation_id,
          u.id AS user_id,
          u.username,
          u.email,

          (
              SELECT m.message
              FROM messages m
              WHERE m.conversation_id = c.id
              ORDER BY m.created_at DESC
              LIMIT 1
          ) AS last_message,

          (
              SELECT m.created_at
              FROM messages m
              WHERE m.conversation_id = c.id
              ORDER BY m.created_at DESC
              LIMIT 1
          ) AS last_message_time

      FROM conversations c

      JOIN conversation_members cm
          ON c.id = cm.conversation_id

      JOIN users u
          ON u.id = cm.user_id

      WHERE c.id IN (
          SELECT conversation_id
          FROM conversation_members
          WHERE user_id = $1
      )

      AND u.id != $1

      ORDER BY last_message_time DESC NULLS LAST;
      `,
      [userId]
    );

    res.json(result.rows);

  } catch (err) {
    console.error(err);
    res.status(500).json({
      error: 'Server error'
    });
  }
});

module.exports = router;