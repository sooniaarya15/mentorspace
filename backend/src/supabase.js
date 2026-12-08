const { createClient } = require('@supabase/supabase-js');

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env');
  process.exit(1);
}

// Service role client: bypasses Row Level Security. Never send this key to the browser.
module.exports = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});