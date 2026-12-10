require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const { authMiddleware } = require('./auth');
const sessionsRouter = require('./routes/sessions');
const { setupSocket } = require('./socket');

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

app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: origins, methods: ['GET', 'POST'] } });

// Sockets: JWT check + all handlers inside src/socket/handlers are loaded automatically
const manager = setupSocket(io);

// REST API for sessions
app.use('/api/sessions', sessionsRouter(manager));

server.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});