const MAX_MESSAGE_LENGTH = 2000;

// Session chat: messages are saved in the database and sent to everyone in the room
function register(io, socket, manager) {
  const user = socket.data.user;

  socket.on('chat-message', async (payload) => {
    const sessionId = payload && payload.sessionId;
    if (!sessionId || socket.data.sessionId !== sessionId) return;

    const text = typeof payload.content === 'string' ? payload.content.trim() : '';
    if (!text || text.length > MAX_MESSAGE_LENGTH) return;

    await manager.postMessage(sessionId, user, text);
  });
}

module.exports = { register };