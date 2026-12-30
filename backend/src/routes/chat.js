const express = require('express');
const pool = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/chat/conversations
router.get('/conversations', requireAuth, async (req, res) => {
  try {
    const uid = req.user.user_id;
    const [rows] = await pool.execute(
      `SELECT c.conversation_id, c.context_title, c.updated_at,
              CASE WHEN c.buyer_id = ? THEN s.username ELSE b.username END AS peer_name,
              (SELECT text FROM messages m WHERE m.conversation_id = c.conversation_id ORDER BY m.created_at DESC LIMIT 1) AS last_message
       FROM conversations c
       JOIN users b ON b.user_id = c.buyer_id
       JOIN users s ON s.user_id = c.seller_id
       WHERE (c.buyer_id = ? AND c.deleted_for_buyer = 0)
          OR (c.seller_id = ? AND c.deleted_for_seller = 0)
       ORDER BY c.updated_at DESC`,
      [uid, uid, uid],
    );
    // Mark incoming messages as delivered when user fetches conversations
    if (rows.length > 0) {
      const convIds = rows.map(r => r.conversation_id);
      await pool.query(
        `UPDATE messages SET is_delivered = 1 WHERE conversation_id IN (?) AND sender_id != ? AND is_delivered = 0`,
        [convIds, uid],
      );
    }
    return res.json({ conversations: rows });
  } catch (err) {
    console.error('List conversations error:', err);
    return res.status(500).json({ error: 'Failed to load conversations' });
  }
});

// POST /api/chat/conversations
router.post('/conversations', requireAuth, async (req, res) => {
  try {
    let { seller_id, peer_username, context_title } = req.body;
    const buyer_id = req.user.user_id;
    if (!seller_id && peer_username) {
      const [uRows] = await pool.execute(
        'SELECT user_id FROM users WHERE username = ? LIMIT 1',
        [String(peer_username).trim()],
      );
      if (uRows.length > 0) {
        seller_id = uRows[0].user_id;
      }
    }
    if (!seller_id || !context_title) {
      return res
        .status(400)
        .json({ error: 'seller_id (or peer_username) and context_title required' });
    }

    const [existing] = await pool.execute(
      `SELECT conversation_id FROM conversations
       WHERE buyer_id = ? AND seller_id = ? AND context_title = ? LIMIT 1`,
      [buyer_id, seller_id, context_title],
    );
    if (existing.length > 0) {
      await pool.execute(
        'UPDATE conversations SET deleted_for_buyer = 0, deleted_for_seller = 0 WHERE conversation_id = ?',
        [existing[0].conversation_id],
      );
      return res.json({ conversation_id: existing[0].conversation_id });
    }

    const [result] = await pool.execute(
      `INSERT INTO conversations (buyer_id, seller_id, context_title)
       VALUES (?, ?, ?)`,
      [buyer_id, seller_id, context_title],
    );
    return res.status(201).json({ conversation_id: result.insertId });
  } catch (err) {
    console.error('Create conversation error:', err);
    return res.status(500).json({ error: 'Failed to start conversation' });
  }
});

// GET /api/chat/conversations/:id/messages
router.get('/conversations/:id/messages', requireAuth, async (req, res) => {
  try {
    const uid = String(req.user.user_id);
    const [rows] = await pool.execute(
      `SELECT m.message_id, m.sender_id, m.text, m.created_at,
              m.deleted_for_everyone, m.deleted_for_users, m.reaction,
              m.is_delivered, m.is_read,
              u.username AS sender_name
       FROM messages m
       JOIN users u ON u.user_id = m.sender_id
       WHERE m.conversation_id = ?
       ORDER BY m.created_at ASC`,
      [req.params.id],
    );
    // Mark incoming messages as delivered & read when receiver opens the chat
    await pool.execute(
      'UPDATE messages SET is_delivered = 1, is_read = 1 WHERE conversation_id = ? AND sender_id != ? AND is_read = 0',
      [req.params.id, req.user.user_id],
    );
    const visible = rows.filter(m => {
      if (!m.deleted_for_users) return true;
      const ids = String(m.deleted_for_users).split(',');
      return !ids.includes(uid);
    });
    return res.json({ messages: visible });
  } catch (err) {
    console.error('Get messages error:', err);
    return res.status(500).json({ error: 'Failed to load messages' });
  }
});

// POST /api/chat/conversations/:id/messages
router.post('/conversations/:id/messages', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Message text is required' });
    }
    const conversationId = Number(req.params.id);

    const [result] = await pool.execute(
      'INSERT INTO messages (conversation_id, sender_id, text) VALUES (?, ?, ?)',
      [conversationId, req.user.user_id, text.trim()],
    );
    await pool.execute(
      'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE conversation_id = ?',
      [conversationId],
    );

    const msgPayload = {
      message_id: result.insertId,
      conversation_id: conversationId,
      sender_id: req.user.user_id,
      sender_name: req.user.username,
      text: text.trim(),
      created_at: new Date().toISOString(),
    };

    const io = req.app.get('io');
    if (io) {
      io.to(`chat:${conversationId}`).emit('new_message', msgPayload);
    }

    // Send Expo Push Notification to receiver if they have a push_token
    try {
      const [convRows] = await pool.execute(
        'SELECT buyer_id, seller_id, context_title FROM conversations WHERE conversation_id = ? LIMIT 1',
        [conversationId],
      );
      if (convRows.length > 0) {
        const conv = convRows[0];
        const receiverId =
          Number(conv.buyer_id) === Number(req.user.user_id)
            ? conv.seller_id
            : conv.buyer_id;
        const [uRows] = await pool.execute(
          'SELECT push_token FROM users WHERE user_id = ? LIMIT 1',
          [receiverId],
        );
        const pushToken = uRows[0]?.push_token;
        if (pushToken && pushToken.startsWith('ExponentPushToken')) {
          await fetch('https://exp.host/--/api/v2/push/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: pushToken,
              sound: 'default',
              title: `${req.user.username} • ${conv.context_title}`,
              body: text.trim(),
              data: { conversationId },
            }),
          });
        }
      }
    } catch {
      // Ignore push errors
    }

    return res.status(201).json(msgPayload);
  } catch (err) {
    console.error('Send message error:', err);
    return res.status(500).json({ error: 'Failed to send message' });
  }
});

// DELETE /api/chat/conversations/:id (Delete chat for current user)
router.delete('/conversations/:id', requireAuth, async (req, res) => {
  try {
    const uid = req.user.user_id;
    const convId = Number(req.params.id);
    await pool.execute(
      `UPDATE conversations
       SET deleted_for_buyer = CASE WHEN buyer_id = ? THEN 1 ELSE deleted_for_buyer END,
           deleted_for_seller = CASE WHEN seller_id = ? THEN 1 ELSE deleted_for_seller END
       WHERE conversation_id = ? AND (buyer_id = ? OR seller_id = ?)`,
      [uid, uid, convId, uid, uid],
    );
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete conversation error:', err);
    return res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

// DELETE /api/chat/messages/:id?mode=me|everyone
router.delete('/messages/:id', requireAuth, async (req, res) => {
  try {
    const uid = req.user.user_id;
    const msgId = Number(req.params.id);
    const mode = req.query.mode === 'everyone' ? 'everyone' : 'me';
    const [rows] = await pool.execute(
      'SELECT sender_id, deleted_for_users FROM messages WHERE message_id = ? LIMIT 1',
      [msgId],
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Message not found' });
    }
    if (mode === 'everyone') {
      if (Number(rows[0].sender_id) !== Number(uid)) {
        return res.status(403).json({ error: 'Only sender can delete for everyone' });
      }
      await pool.execute(
        "UPDATE messages SET deleted_for_everyone = 1, text = 'This message was deleted' WHERE message_id = ?",
        [msgId],
      );
      return res.json({ ok: true, mode: 'everyone' });
    }
    const existing = rows[0].deleted_for_users ? String(rows[0].deleted_for_users).split(',') : [];
    if (!existing.includes(String(uid))) {
      existing.push(String(uid));
    }
    await pool.execute(
      'UPDATE messages SET deleted_for_users = ? WHERE message_id = ?',
      [existing.join(','), msgId],
    );
    return res.json({ ok: true, mode: 'me' });
  } catch (err) {
    console.error('Delete message error:', err);
    return res.status(500).json({ error: 'Failed to delete message' });
  }
});

// PATCH /api/chat/messages/:id/reaction
router.patch('/messages/:id/reaction', requireAuth, async (req, res) => {
  try {
    const msgId = Number(req.params.id);
    const { reaction } = req.body;
    await pool.execute(
      'UPDATE messages SET reaction = ? WHERE message_id = ?',
      [reaction || null, msgId],
    );
    return res.json({ ok: true, reaction: reaction || null });
  } catch (err) {
    console.error('Reaction error:', err);
    return res.status(500).json({ error: 'Failed to update reaction' });
  }
});

module.exports = router;

