const fs = require('fs');
const path = require('path');
const { getUserFromToken } = require('../auth');
const { createRoomManager } = require('./rooms');

// Every file inside ./handlers is loaded automatically.
// A handler can export:
//   register(io, socket, manager)  -> runs for every new socket connection
//   init(io, manager)              -> runs once when the server starts
const handlersDir = path.join(__dirname, 'handlers');
const handlers = fs
  .readdirSync(handlersDir)
  .filter((file) => file.endsWith('.js'))
  .sort()
  .map((file) => require(path.join(handlersDir, file)));

function setupSocket(io) {
  const manager = createRoomManager(io);

  // JWT check: the browser sends its Supabase token in socket.handshake.auth.token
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

  handlers.forEach((h) => {
    if (typeof h.init === 'function') h.init(io, manager);
  });

  io.on('connection', (socket) => {
    handlers.forEach((h) => {
      if (typeof h.register === 'function') h.register(io, socket, manager);
    });
  });

  return manager;
}

module.exports = { setupSocket };