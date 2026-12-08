const supabase = require('./supabase');

// Verifies a Supabase JWT and returns { id, name, role, email } or null.
async function getUserFromToken(token) {
  if (!token) return null;

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data || !data.user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, full_name, role')
    .eq('id', data.user.id)
    .maybeSingle();
  if (!profile) return null;

  return {
    id: profile.id,
    name: profile.full_name || data.user.email || 'User',
    role: profile.role,
    email: data.user.email,
  };
}

// Express middleware: requires "Authorization: Bearer <jwt>"
async function authMiddleware(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    const user = await getUserFromToken(token);
    if (!user) return res.status(401).json({ error: 'Unauthorized' });
    req.user = user;
    next();
  } catch (err) {
    console.error('auth error', err);
    res.status(401).json({ error: 'Unauthorized' });
  }
}

// Express middleware: only allow one role (mentor or student)
function requireRole(role) {
  return (req, res, next) => {
    if (req.user && req.user.role === role) return next();
    res.status(403).json({ error: `Only ${role}s can do this` });
  };
}

module.exports = { getUserFromToken, authMiddleware, requireRole };