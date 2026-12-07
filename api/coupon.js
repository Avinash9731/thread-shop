const { read, couponPercent, send } = require('../lib/db');
const S = require('../lib/settings');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const code = String(b.code || '').trim().toUpperCase().slice(0, 40);
  try {
    const s = await S.get();
    if (!s.coupons) return send(res, 200, { ok: false });
    const { doc } = await read(['coupons']);
    const percent = code ? couponPercent(doc, code) : 0;
    if (!percent) return send(res, 200, { ok: false });
    send(res, 200, { ok: true, code, percent });
  } catch (e) { console.error(e); send(res, 500, { ok: false }); }
};
