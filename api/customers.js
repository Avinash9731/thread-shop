const crypto = require('crypto');
const { q, send } = require('../lib/db');
const secret = () => process.env.SESSION_SECRET || '';
const hmac = (s) => crypto.createHmac('sha256', secret()).update('admin.' + s).digest('hex');
const eq = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
function authed(req) {
  const m = /(?:^|;\s*)ta=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m || !secret()) return false;
  return Date.now() < +m[1] && eq(hmac(m[1]), m[2]);
}
// Admin only: list registered customers with order counts.
module.exports = async (req, res) => {
  if (req.method !== 'POST' || req.headers['x-admin'] !== '1') return send(res, 400, { ok: false });
  if (!authed(req)) return send(res, 401, { ok: false, error: 'Please log in.' });
  try {
    const r = await q(`select c.id,c.name,c.email,c.phone,c.created_at,
      (select count(*) from orders o where o.customer_id=c.id)::int as orders,
      (select coalesce(sum(total),0) from orders o where o.customer_id=c.id and o.status<>'cancelled')::int as spent,
      (select count(*) from addresses a where a.customer_id=c.id)::int as addresses
      from customers c order by c.created_at desc limit 500`);
    send(res, 200, { ok: true, customers: r.rows });
  } catch (e) { console.error(e); send(res, 500, { ok: false, error: 'Server error.' }); }
};
