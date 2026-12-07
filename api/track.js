const { record } = require('../lib/stats');
const { send } = require('../lib/db');
const KINDS = ['pv', 'view', 'cart', 'checkout'];
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  try {
    if (!KINDS.includes(b.k) || typeof b.v !== 'string' || b.v.length < 6) return send(res, 400, { ok: false });
    let ref = 'Direct';
    try { if (b.r) { const h = new URL(String(b.r)).hostname.replace(/^www\./, ''); if (h && !/vercel\.app$/.test(h)) ref = h.slice(0, 40); } } catch (e) {}
    const p = String(b.p || '/').split('?')[0].replace(/[^a-zA-Z0-9_\-./]/g, '').slice(0, 60) || '/';
    const s = String(b.s || '').replace(/[^a-z0-9_]/g, '').slice(0, 40);
    if ((b.k === 'view' || b.k === 'cart') && !s) return send(res, 400, { ok: false });
    await record({ k: b.k, v: b.v, p, s, ref, dev: +b.w < 768 ? 'Mobile' : 'Desktop' });
    send(res, 200, { ok: true });
  } catch (e) { console.error(e); send(res, 200, { ok: false }); }
};
