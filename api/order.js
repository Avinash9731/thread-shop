const crypto = require('crypto');
const { read, mutate, q, HttpError, couponPercent, calcTotals, send } = require('../lib/db');
const A = require('../lib/auth');
const { notify } = require('../lib/notify');
const S = require('../lib/settings');

const rz = async (path, opt) => {
  const auth = Buffer.from(process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET).toString('base64');
  const r = await fetch('https://api.razorpay.com/v1' + path, { ...(opt || {}), headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { console.error('razorpay', r.status, JSON.stringify(j)); throw new HttpError(502, (j.error && j.error.description) || 'Payment service error. Try again.'); }
  return j;
};

function cleanTo(to) {
  const f = {};
  for (const k of ['name', 'email', 'phone', 'addr', 'city', 'state', 'pin']) f[k] = String((to || {})[k] == null ? '' : to[k]).trim();
  f.phone = f.phone.replace(/\s/g, '');
  let err = null;
  if (f.name.length < 2 || f.name.length > 80) err = 'Enter your full name.';
  else if (!/^\S+@\S+\.\S+$/.test(f.email) || f.email.length > 120) err = 'Enter a valid email address.';
  else if (!/^[6-9]\d{9}$/.test(f.phone)) err = 'Enter a 10-digit mobile number.';
  else if (f.addr.length < 6 || f.addr.length > 200) err = 'Enter your street address.';
  else if (f.city.length < 2 || f.city.length > 60) err = 'Enter your city.';
  else if (!f.state || f.state.length > 40) err = 'Choose your state.';
  else if (!/^\d{6}$/.test(f.pin)) err = 'Enter a 6-digit PIN code.';
  return { f, err };
}

// Validates stock and prices lines against the products in doc; decrements stock when dec is true.
function price(doc, lines, couponStr, dec) {
  const items = [];
  let sub = 0;
  for (const ln of lines) {
    const pid = parseInt(ln.id, 10), qty = parseInt(ln.q, 10), size = String(ln.s || '').trim();
    if (!(qty >= 1 && qty <= 10)) throw new HttpError(409, 'Invalid quantity.');
    const p = doc.products.find((x) => x.id === pid && x.active);
    if (!p) throw new HttpError(409, 'A product in your cart is no longer available.');
    if (!p.sizes.split(',').map((s) => s.trim()).includes(size)) throw new HttpError(409, 'Pick a valid size for ' + p.name + '.');
    if (p.stock < qty) throw new HttpError(409, p.name + ' is out of stock or has fewer pieces than you asked for.');
    if (dec) p.stock -= qty;
    items.push({ pid, name: p.name, size, qty, price: p.price });
    sub += p.price * qty;
  }
  const coupon = String(couponStr || '').trim().toUpperCase();
  const pct = couponPercent(doc, coupon);
  return { items, t: calcTotals(sub, pct), coupon: pct ? coupon : '' };
}

function shape(o, f, payLabel) {
  const m = o.pay;
  return {
    id: o.code, date: o.created_at,
    items: o.items.map((i) => ({ n: i.name, s: i.size, q: i.qty, p: i.price })),
    totals: { sub: o.subtotal, disc: o.discount, ship: o.shipping, total: o.total, n: o.items.reduce((a, i) => a + i.qty, 0) },
    pay: m === 'cod' ? 'cod' : m === 'upi' ? 'upi' : 'card',
    payLabel: payLabel || '',
    to: f,
  };
}

async function place(lines, f, couponStr, cid, pay, note, expect) {
  return mutate((doc) => {
    const { items, t, coupon } = price(doc, lines, couponStr, true);
    if (expect != null && t.total !== expect) throw new HttpError(409, 'Prices changed during payment.');
    const code = 'THREAD-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const o = { code, customer_id: cid || null, ...f, pay, status: 'new', items, subtotal: t.sub, discount: t.disc, shipping: t.ship, total: t.total, coupon, note: note || '', created_at: new Date().toISOString() };
    doc.orders.push(o);
    return o;
  }, ['products', 'coupons']);
}

const LABEL = { upi: 'UPI', card: 'Card', netbanking: 'Net banking', wallet: 'Wallet', cod: 'Cash on delivery' };
const alert = (o, f, how) => notify('New order ' + o.code + '\n' + o.items.map((i) => i.name + ' (' + i.size + ') x' + i.qty).join('\n') + '\nTotal: Rs ' + o.total + (o.coupon ? ' (coupon ' + o.coupon + ')' : '') + ' | ' + how + '\n' + f.name + ', ' + f.phone + '\n' + f.addr + ', ' + f.city + ', ' + f.state + ' ' + f.pin).catch(() => {});

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'POST only' });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  try {
    const s = await S.get();
    if (!s.open) return send(res, 403, { ok: false, error: 'We are not taking orders right now. Please check back soon.' });
    const cid = await A.currentCustomer(req);

    if (b.action === 'verify') {
      if (!S.keysSet()) return send(res, 400, { ok: false, error: 'Online payments are not set up.' });
      const oid = String(b.razorpay_order_id || ''), pid = String(b.razorpay_payment_id || ''), sig = String(b.razorpay_signature || '');
      const exp = crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(oid + '|' + pid).digest('hex');
      const ok = sig.length === exp.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(exp));
      if (!ok) return send(res, 400, { ok: false, error: 'Payment could not be verified.' });
      const del = await q('delete from meta where k=$1 returning v', ['pend_' + oid]);
      if (!del.rows.length) return send(res, 409, { ok: false, error: 'This payment was already processed or has expired. Contact us with payment ID ' + pid + '.' });
      const pend = JSON.parse(del.rows[0].v);
      let method = 'card';
      try { const p = await rz('/payments/' + encodeURIComponent(pid)); if (['upi', 'card', 'netbanking', 'wallet'].includes(p.method)) method = p.method; } catch (e) { /* keep default */ }
      let order;
      try {
        order = await place(pend.items, pend.f, pend.coupon, pend.cid, method, 'Razorpay ' + pid, pend.total);
      } catch (e) {
        await q('insert into meta(k,v) values($1,$2) on conflict(k) do nothing', ['pend_' + oid, del.rows[0].v]).catch(() => {});
        if (e instanceof HttpError) return send(res, e.status, { ok: false, error: e.message + ' Your payment ' + pid + ' will be refunded; contact us if not.' });
        throw e;
      }
      await alert(order, pend.f, 'PAID ONLINE (' + method + ')');
      return send(res, 200, { ok: true, order: shape(order, pend.f, LABEL[method]) });
    }

    const { f, err } = cleanTo(b.to);
    const lines = Array.isArray(b.items) ? b.items : [];
    let e2 = err;
    if (!e2 && (!lines.length || lines.length > 30)) e2 = 'Your cart is empty.';
    if (e2) return send(res, 422, { ok: false, error: e2 });
    const couponStr = s.coupons ? b.coupon : '';

    if (b.action === 'init') {
      if (!S.onlineOn(s)) return send(res, 403, { ok: false, error: 'Online payment is unavailable right now.' });
      const { doc } = await read(['products', 'coupons']);
      const { t } = price(doc, lines, couponStr, false);
      const rzo = await rz('/orders', { method: 'POST', body: JSON.stringify({ amount: t.total * 100, currency: 'INR', payment_capture: 1, receipt: 'T' + Date.now().toString(36) }) });
      const items = lines.map((l) => ({ id: parseInt(l.id, 10), s: String(l.s || ''), q: parseInt(l.q, 10) }));
      await q('insert into meta(k,v) values($1,$2) on conflict(k) do update set v=excluded.v', ['pend_' + rzo.id, JSON.stringify({ items, f, coupon: String(couponStr || ''), cid: cid || null, total: t.total, ts: Date.now() })]);
      q("delete from meta where k like 'pend_%' and (v::json->>'ts')::bigint < $1", [Date.now() - 2 * 864e5]).catch(() => {});
      return send(res, 200, { ok: true, online: { key: process.env.RAZORPAY_KEY_ID, order_id: rzo.id, amount: rzo.amount, method: { upi: s.upi, card: s.card, netbanking: s.netbanking, wallet: s.wallet } } });
    }

    if (!s.cod) return send(res, 403, { ok: false, error: 'Cash on delivery is unavailable right now.' });
    const order = await place(lines, f, couponStr, cid, 'cod', '');
    await alert(order, f, 'COD');
    send(res, 200, { ok: true, order: shape(order, f, '') });
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { ok: false, error: e.message });
    console.error(e);
    send(res, 500, { ok: false, error: 'Could not place the order. Please try again.' });
  }
};
