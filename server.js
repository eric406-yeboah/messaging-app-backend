require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const authRoutes = require('./routes/auth');
const authenticate = require('./middleware/auth');

const conversationRoutes = require('./routes/conversation');
const messageRoutes = require('./routes/message');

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

// Auth Routes
app.use('/api/auth', authRoutes);

// Conversation Routes
app.use('/api/conversations', conversationRoutes);

// Message Routes
app.use('/api/messages', messageRoutes);

// Health Check Route
app.get('/health', (req, res) => {
  res.send('OK');
});

// Protected Route Example
app.get('/api/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// ======================
// SOCKET.IO
// ======================
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('joinRoom', (conversationId) => {
    socket.join(conversationId);
  });

  socket.on('sendMessage', (data) => {
    const { conversationId, message } = data;

    io.to(conversationId).emit('receiveMessage', message);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// ======================
const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});