const crypto = require('crypto');
const { send } = require('../lib/db');
const S = require('../lib/settings');
const secret = () => process.env.SESSION_SECRET || '';
const hmac = (s) => crypto.createHmac('sha256', secret()).update('admin.' + s).digest('hex');
const eq = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
function authed(req) {
  const m = /(?:^|;\s*)ta=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m || !secret()) return false;
  return Date.now() < +m[1] && eq(hmac(m[1]), m[2]);
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    if (req.method === 'GET') {
      const s = await S.get();
      return send(res, 200, { ok: true, open: s.open, coupons: s.coupons, cod: s.cod, online: S.onlineOn(s), methods: { upi: s.upi, card: s.card, netbanking: s.netbanking, wallet: s.wallet } });
    }
    if (req.method !== 'POST') return send(res, 405, { ok: false });
    if (req.headers['x-admin'] !== '1' || !authed(req)) return send(res, 401, { ok: false, error: 'Please log in.' });
    const b = typeof req.body === 'object' && req.body ? req.body : {};
    let s;
    if (b.action === 'save') s = await S.set(b.patch || {});
    else s = await S.get();
    const kid = process.env.RAZORPAY_KEY_ID || '';
    send(res, 200, { ok: true, settings: s, razorpay: { set: S.keysSet(), mode: kid.startsWith('rzp_live') ? 'live' : kid ? 'test' : null } });
  } catch (e) { console.error(e); send(res, 500, { ok: false, error: 'Could not load settings.' }); }
};
