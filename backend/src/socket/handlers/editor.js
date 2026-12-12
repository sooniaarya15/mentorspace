const { LANGUAGES } = require('../../constants');

const MAX_CODE_LENGTH = 200000;

// Shared editor: last-write-wins (the newest text simply replaces the old one)
function register(io, socket, manager) {
  const user = socket.data.user;

  // Returns the room only if this socket really joined this session
  const roomFor = (sessionId) => {
    if (!sessionId || socket.data.sessionId !== sessionId) return null;
    return manager.rooms.get(sessionId) || null;
  };

  socket.on('code-change', (payload) => {
    const sessionId = payload && payload.sessionId;
    const code = payload && payload.code;
    const room = roomFor(sessionId);
    if (!room || typeof code !== 'string' || code.length > MAX_CODE_LENGTH) return;

    room.code = code;
    socket.to(sessionId).emit('code-change', { code, userId: user.id });
    manager.scheduleSave(sessionId);
  });

  socket.on('language-change', (payload) => {
    const sessionId = payload && payload.sessionId;
    const language = payload && payload.language;
    const room = roomFor(sessionId);
    if (!room || !LANGUAGES.includes(language)) return;

    room.language = language;
    socket.to(sessionId).emit('language-change', { language });
    manager.scheduleSave(sessionId);
  });

  // Optional: show where the other person's cursor is
  socket.on('cursor-change', (payload) => {
    const sessionId = payload && payload.sessionId;
    const position = payload && payload.position;
    const room = roomFor(sessionId);
    if (!room || !position) return;

    const lineNumber = Number(position.lineNumber);
    const column = Number(position.column);
    if (!Number.isFinite(lineNumber) || !Number.isFinite(column)) return;

    socket.to(sessionId).emit('cursor-change', {
      userId: user.id,
      name: user.name,
      position: { lineNumber, column },
    });
  });
}

module.exports = { register };