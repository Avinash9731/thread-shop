const { q } = require('./db');
const DEF = { open: true, coupons: true, cod: true, online: true, upi: true, card: true, netbanking: true, wallet: false };
async function get() {
  let o = {};
  try { const r = await q("select v from meta where k='settings'"); if (r.rows[0]) o = JSON.parse(r.rows[0].v) || {}; } catch (e) { o = {}; }
  return { ...DEF, ...o };
}
async function set(patch) {
  const cur = await get();
  for (const k of Object.keys(DEF)) if (patch && typeof patch[k] === 'boolean') cur[k] = patch[k];
  await q("insert into meta(k,v) values('settings',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(cur)]);
  return cur;
}
const keysSet = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
const onlineOn = (s) => !!(s.online && keysSet() && (s.upi || s.card || s.netbanking || s.wallet));
module.exports = { get, set, keysSet, onlineOn, DEF };
