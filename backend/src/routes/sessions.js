const express = require('express');
const supabase = require('../supabase');
const { authMiddleware, requireRole } = require('../auth');
const { LANGUAGES } = require('../constants');

// Catches errors from async route handlers
const wrap = (fn) => (req, res) => {
  Promise.resolve(fn(req, res)).catch((err) => {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });
};

async function findSession(id) {
  const { data } = await supabase.from('sessions').select('*').eq('id', id).maybeSingle();
  return data || null;
}

const isParticipant = (session, userId) =>
  session.mentor_id === userId || session.student_id === userId;

module.exports = function sessionsRouter(manager) {
  const router = express.Router();
  router.use(authMiddleware);

  // Mentor: create a session
  router.post(
    '/',
    requireRole('mentor'),
    wrap(async (req, res) => {
      const body = req.body || {};
      const title = String(body.title || '').trim().slice(0, 100) || 'Mentoring session';
      const language = LANGUAGES.includes(body.language) ? body.language : 'javascript';

      const { data, error } = await supabase
        .from('sessions')
        .insert({ mentor_id: req.user.id, title, language })
        .select()
        .single();
      if (error) return res.status(400).json({ error: error.message });
      res.status(201).json({ session: data });
    })
  );

  // List my sessions (mentor: sessions I created, student: sessions I joined)
  router.get(
    '/',
    wrap(async (req, res) => {
      const column = req.user.role === 'mentor' ? 'mentor_id' : 'student_id';
      const { data, error } = await supabase
        .from('sessions')
        .select('id, mentor_id, student_id, title, status, language, started_at, ended_at, created_at')
        .eq(column, req.user.id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) return res.status(400).json({ error: error.message });
      res.json({ sessions: data });
    })
  );

  // Get one session (participants only)
  router.get(
    '/:id',
    wrap(async (req, res) => {
      const session = await findSession(req.params.id);
      if (!session) return res.status(404).json({ error: 'Session not found' });
      if (!isParticipant(session, req.user.id)) {
        return res.status(403).json({ error: 'You are not part of this session' });
      }
      res.json({ session });
    })
  );

  // Student: join via the invite link (first student wins, it is 1-on-1)
  router.post(
    '/:id/join',
    requireRole('student'),
    wrap(async (req, res) => {
      const session = await findSession(req.params.id);
      if (!session) return res.status(404).json({ error: 'Session not found' });
      if (session.status === 'ended') return res.status(410).json({ error: 'This session has ended' });
      if (session.student_id === req.user.id) return res.json({ session });
      if (session.student_id) {
        return res.status(403).json({ error: 'This session already has a student' });
      }

      const { data, error } = await supabase
        .from('sessions')
        .update({ student_id: req.user.id })
        .eq('id', session.id)
        .is('student_id', null)
        .select()
        .maybeSingle();
      if (error || !data) {
        return res.status(409).json({ error: 'Could not join. Someone else may have joined first.' });
      }
      res.json({ session: data });
    })
  );

  // Mentor: start the session
  router.post(
    '/:id/start',
    requireRole('mentor'),
    wrap(async (req, res) => {
      const session = await findSession(req.params.id);
      if (!session || session.mentor_id !== req.user.id) {
        return res.status(404).json({ error: 'Session not found' });
      }
      if (session.status === 'ended') return res.status(400).json({ error: 'Session already ended' });
      if (session.status === 'active') return res.json({ session });

      const startedAt = new Date().toISOString();
      const { data, error } = await supabase
        .from('sessions')
        .update({ status: 'active', started_at: startedAt })
        .eq('id', session.id)
        .select()
        .single();
      if (error) return res.status(400).json({ error: error.message });

      manager.setStatus(session.id, 'active', startedAt);
      res.json({ session: data });
    })
  );

  // Mentor: end the session for everyone
  router.post(
    '/:id/end',
    requireRole('mentor'),
    wrap(async (req, res) => {
      const session = await findSession(req.params.id);
      if (!session || session.mentor_id !== req.user.id) {
        return res.status(404).json({ error: 'Session not found' });
      }
      if (session.status !== 'ended') {
        await manager.endSession(session.id, 'The mentor ended the session');
      }
      res.json({ ok: true });
    })
  );

  return router;
};