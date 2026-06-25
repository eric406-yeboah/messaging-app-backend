require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const authenticate = require('./middleware/auth');
const conversationRoutes = require('./routes/conversation');
const messageRoutes = require('./routes/message');
const db = require('./db');

// DEBUG
console.log('authRoutes:', authRoutes);
console.log('authRoutes type:', typeof authRoutes);
console.log('authenticate:', authenticate);
console.log('authenticate type:', typeof authenticate);

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:3000',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// ======================
// ROUTES
// ======================
app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/messages', messageRoutes);

app.get('/health', (req, res) => {
  res.send('OK');
});

app.get('/api/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// ======================
// ONLINE USERS STORE
// ======================
const onlineUsers = new Map();

// ======================
// SOCKET.IO
// ======================
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // User comes online
  socket.on('userOnline', (userId) => {
    onlineUsers.set(userId, socket.id);

    io.emit('onlineUsers', [...onlineUsers.keys()]);
  });

  // Join room
  socket.on('joinRoom', (conversationId) => {
    socket.join(conversationId);
  });

  // Send message + save to DB
  socket.on('sendMessage', async (data) => {
    try {
      const { conversationId, senderId, message } = data;

      const result = await db.query(
        `INSERT INTO messages (conversation_id, sender_id, message)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [conversationId, senderId, message]
      );

      const savedMessage = result.rows[0];

      io.to(conversationId).emit('receiveMessage', savedMessage);

    } catch (err) {
      console.error('Socket message error:', err);
    }
  });

  // Disconnect user
  socket.on('disconnect', () => {
    for (const [userId, socketId] of onlineUsers.entries()) {
      if (socketId === socket.id) {
        onlineUsers.delete(userId);
      }
    }

    io.emit('onlineUsers', [...onlineUsers.keys()]);

    console.log('User disconnected:', socket.id);
  });
});

// ======================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});