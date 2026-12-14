const supabase = require('../../supabase');

// Session cleanup + timeouts. Runs once when the server starts (no per-socket part).
// You can change the limits with environment variables in backend/.env
const EMPTY_TIMEOUT_MS = Number(process.env.EMPTY_TIMEOUT_MINUTES || 15) * 60 * 1000;
const MAX_DURATION_MS = Number(process.env.MAX_SESSION_MINUTES || 120) * 60 * 1000;
const STALE_SCHEDULED_MS = 24 * 60 * 60 * 1000;
const CHECK_EVERY_MS = 60 * 1000;

function init(io, manager) {
  async function sweep() {
    const now = Date.now();

    // 1) Sessions that are in memory
    for (const room of [...manager.rooms.values()]) {
      if (room.emptySince && now - room.emptySince > EMPTY_TIMEOUT_MS) {
        await manager.endSession(room.id, 'The session was closed because nobody was connected for a while.');
      } else if (room.startedAt && now - room.startedAt > MAX_DURATION_MS) {
        await manager.endSession(room.id, 'The maximum session time was reached.');
      }
    }

    // 2) Sessions only in the database (for example after a server restart)
    const endedAt = new Date().toISOString();
    const tooOld = new Date(now - MAX_DURATION_MS).toISOString();
    const stale = new Date(now - STALE_SCHEDULED_MS).toISOString();

    await supabase
      .from('sessions')
      .update({ status: 'ended', ended_at: endedAt })
      .eq('status', 'active')
      .lt('started_at', tooOld);

    await supabase
      .from('sessions')
      .update({ status: 'ended', ended_at: endedAt })
      .eq('status', 'scheduled')
      .lt('created_at', stale);
  }

  const timer = setInterval(() => {
    sweep().catch((err) => console.error('Session cleanup failed:', err.message));
  }, CHECK_EVERY_MS);
  timer.unref(); // do not keep the process alive just for this timer
}

module.exports = { init };