const { q, send } = require('../lib/db');
module.exports = async (req, res) => {
  if (req.method !== 'GET') return send(res, 405, { ok: false });
  const { rows } = await q("select v from meta where k='hero'");
  let slides = null; try { slides = rows[0] ? JSON.parse(rows[0].v) : null; } catch (_) {}
  res.setHeader('Cache-Control', 'public, max-age=60');
  return send(res, 200, { slides });
};
