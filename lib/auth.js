const crypto = require('crypto');
const { q } = require('./db');

const secret = () => process.env.SESSION_SECRET || '';
const sign = (id, exp) => crypto.createHmac('sha256', secret()).update('cust.' + id + '.' + exp).digest('hex');

function hash(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return 'scrypt$' + salt + '$' + crypto.scryptSync(pw, salt, 64).toString('hex');
}
function verify(pw, stored) {
  const [a, salt, h] = String(stored).split('$');
  if (a !== 'scrypt' || !salt || !h) return false;
  const x = crypto.scryptSync(pw, salt, 64), y = Buffer.from(h, 'hex');
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}
function customerId(req) {
  const m = /(?:^|;\s*)tc=(\d+)\.(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m || !secret() || Date.now() > +m[2]) return 0;
  const a = Buffer.from(sign(m[1], m[2])), b = Buffer.from(m[3]);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? +m[1] : 0;
}
// Returns the id only if the customer still exists.
async function currentCustomer(req) {
  const id = customerId(req);
  if (!id) return 0;
  const r = await q('select id from customers where id=$1', [id]);
  return r.rowCount ? id : 0;
}
function setSession(res, id) {
  const exp = Date.now() + 30 * 864e5;
  res.setHeader('Set-Cookie', `tc=${id}.${exp}.${sign(id, exp)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${30 * 86400}`);
}
function clearSession(res) {
  res.setHeader('Set-Cookie', 'tc=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0');
}
module.exports = { hash, verify, customerId, currentCustomer, setSession, clearSession };
