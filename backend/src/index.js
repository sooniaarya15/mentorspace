require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const { authMiddleware, getUserFromToken } = require('./auth');

const PORT = process.env.PORT || 4000;
const origins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((s) => s.trim());

const app = express();
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

// Returns the logged-in user (proves JWT + role lookup works)
app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins, methods: ['GET', 'POST'] } });

// JWT check for sockets
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    const user = await getUserFromToken(token);
    if (!user) return next(new Error('Unauthorized'));
    socket.data.user = user;
    next();
  } catch (err) {
    next(new Error('Unauthorized'));
  }
});

io.on('connection', (socket) => {
  const u = socket.data.user;
  console.log(`Socket connected: ${u.name} (${u.role})`);
});

server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});