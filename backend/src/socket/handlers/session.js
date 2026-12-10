const supabase = require('../../supabase');

// Joining a session room + presence (who is online)
function register(io, socket, manager) {
  const user = socket.data.user;

  socket.on('join-session', async (payload, cb) => {
    const ack = typeof cb === 'function' ? cb : () => {};
    try {
      const sessionId = payload && payload.sessionId;
      if (!sessionId) return ack({ error: 'sessionId is required' });
      if (socket.data.sessionId && socket.data.sessionId !== sessionId) {
        return ack({ error: 'You are already in another session' });
      }

      const { data: row } = await supabase
        .from('sessions')
        .select('*')
        .eq('id', sessionId)
        .maybeSingle();
      if (!row) return ack({ error: 'Session not found' });
      if (row.status === 'ended') return ack({ error: 'This session has ended' });
      if (row.mentor_id !== user.id && row.student_id !== user.id) {
        return ack({ error: 'You are not part of this session' });
      }

      const room = manager.getRoom(row);
      const previous = room.users.get(user.id);

      // Register this socket first, then kick the older one (page refresh or second tab)
      room.users.set(user.id, { socketId: socket.id, name: user.name, role: user.role });
      room.emptySince = null;

      if (previous && previous.socketId !== socket.id) {
        const oldSocket = io.sockets.sockets.get(previous.socketId);
        if (oldSocket) {
          oldSocket.emit('replaced');
          oldSocket.disconnect(true);
        }
      }

      socket.join(sessionId);
      socket.data.sessionId = sessionId;

      const other = [...room.users.entries()].find(([id]) => id !== user.id);
      const peer = other ? { userId: other[0], name: other[1].name, role: other[1].role } : null;

      const { data: recent } = await supabase
        .from('messages')
        .select('*')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: false })
        .limit(100);

      ack({
        state: { code: room.code, language: room.language, status: room.status },
        peer,
        messages: (recent || []).reverse(),
      });

      socket.to(sessionId).emit('peer-joined', { userId: user.id, name: user.name, role: user.role });
      if (!previous) manager.postSystem(sessionId, `${user.name} joined the session`);
    } catch (err) {
      console.error('join-session failed', err);
      ack({ error: 'Could not join the session' });
    }
  });

  socket.on('disconnect', () => {
    const sessionId = socket.data.sessionId;
    if (!sessionId) return;

    const room = manager.rooms.get(sessionId);
    if (!room) return;

    // If this user already reconnected with a newer socket, ignore the old one
    const entry = room.users.get(user.id);
    if (!entry || entry.socketId !== socket.id) return;

    room.users.delete(user.id);
    io.to(sessionId).emit('peer-left', { userId: user.id });
    manager.postSystem(sessionId, `${user.name} left the session`);

    if (room.users.size === 0) {
      room.emptySince = Date.now();
      manager.persist(sessionId);
    }
  });
}

module.exports = { register };