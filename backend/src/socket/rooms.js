const supabase = require('../supabase');

// Keeps the live state of every active session in memory (who is online, current code).
// This is how we track "active sessions". Important data is also saved to the database.
function createRoomManager(io) {
  const rooms = new Map(); // sessionId -> room
  const saveTimers = new Map(); // sessionId -> timeout (debounced code saving)

  function getRoom(row) {
    let room = rooms.get(row.id);
    if (!room) {
      room = {
        id: row.id,
        code: row.code || '',
        language: row.language || 'javascript',
        status: row.status,
        startedAt: row.started_at ? new Date(row.started_at).getTime() : null,
        users: new Map(), // userId -> { socketId, name, role }
        emptySince: null,
      };
      rooms.set(row.id, room);
    }
    return room;
  }

  async function persist(sessionId) {
    const room = rooms.get(sessionId);
    if (!room) return;
    const { error } = await supabase
      .from('sessions')
      .update({ code: room.code, language: room.language })
      .eq('id', sessionId);
    if (error) console.error('Saving code failed:', error.message);
  }

  // Save the code 1.5 seconds after the last change (not on every keystroke)
  function scheduleSave(sessionId, delay = 1500) {
    clearTimeout(saveTimers.get(sessionId));
    saveTimers.set(
      sessionId,
      setTimeout(() => {
        saveTimers.delete(sessionId);
        persist(sessionId);
      }, delay)
    );
  }

  async function postMessage(sessionId, user, content) {
    const { data, error } = await supabase
      .from('messages')
      .insert({ session_id: sessionId, sender_id: user.id, sender_name: user.name, content })
      .select()
      .single();
    if (error) {
      console.error('Saving message failed:', error.message);
      return;
    }
    io.to(sessionId).emit('chat-message', data);
  }

  async function postSystem(sessionId, content) {
    const { data, error } = await supabase
      .from('messages')
      .insert({ session_id: sessionId, content, is_system: true, sender_name: 'System' })
      .select()
      .single();
    if (error) {
      console.error('Saving system message failed:', error.message);
      return;
    }
    io.to(sessionId).emit('chat-message', data);
  }

  function setStatus(sessionId, status, startedAtIso) {
    const room = rooms.get(sessionId);
    if (room) {
      room.status = status;
      if (startedAtIso) room.startedAt = new Date(startedAtIso).getTime();
    }
    io.to(sessionId).emit('session-status', { status });
    if (status === 'active') postSystem(sessionId, 'The mentor started the session');
  }

  async function endSession(sessionId, reason) {
    clearTimeout(saveTimers.get(sessionId));
    saveTimers.delete(sessionId);

    const room = rooms.get(sessionId);
    const update = { status: 'ended', ended_at: new Date().toISOString() };
    if (room) {
      update.code = room.code;
      update.language = room.language;
    }
    const { error } = await supabase.from('sessions').update(update).eq('id', sessionId);
    if (error) console.error('Ending session failed:', error.message);

    io.to(sessionId).emit('session-ended', { reason });
    io.in(sessionId).socketsLeave(sessionId);
    rooms.delete(sessionId);
  }

  return { rooms, getRoom, persist, scheduleSave, postMessage, postSystem, setStatus, endSession };
}

module.exports = { createRoomManager };