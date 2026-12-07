const { q, send, HttpError } = require('../lib/db');
const A = require('../lib/auth');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const s = (v, n) => String(v == null ? '' : v).trim().slice(0, n);

function addressFields(b) {
  const f = { label: s(b.label, 20) || 'Home', name: s(b.name, 80), phone: s(b.phone, 20).replace(/\s/g, ''), addr: s(b.addr, 200), city: s(b.city, 60), state: s(b.state, 40), pin: s(b.pin, 6) };
  let err = null;
  if (f.name.length < 2) err = 'Enter the full name.';
  else if (!/^[6-9]\d{9}$/.test(f.phone)) err = 'Enter a 10-digit mobile number.';
  else if (f.addr.length < 6) err = 'Enter the street address.';
  else if (f.city.length < 2) err = 'Enter the city.';
  else if (!f.state) err = 'Choose the state.';
  else if (!/^\d{6}$/.test(f.pin)) err = 'Enter a 6-digit PIN code.';
  if (err) throw new HttpError(422, err);
  return f;
}
const ADDR_COLS = 'id,label,name,phone,addr,city,state,pin,is_default';

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  if (req.headers['x-acct'] !== '1') return send(res, 400, { ok: false, error: 'Bad request' });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const a = b.action;
  try {
    if (a === 'signup') {
      const name = s(b.name, 80), email = s(b.email, 120).toLowerCase(), phone = s(b.phone, 20).replace(/\s/g, ''), pw = String(b.password || '');
      if (name.length < 2) throw new HttpError(422, 'Enter your full name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(422, 'Enter a valid email address.');
      if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(422, 'Enter a 10-digit mobile number.');
      if (pw.length < 6 || pw.length > 72) throw new HttpError(422, 'Use a password of 6 to 72 characters.');
      let id;
      try { id = (await q('insert into customers(name,email,phone,pass) values($1,$2,$3,$4) returning id', [name, email, phone, A.hash(pw)])).rows[0].id; }
      catch (e) { if (e && e.code === '23505') throw new HttpError(409, 'An account with this email or mobile number already exists. Try logging in.'); throw e; }
      await q('update orders set customer_id=$1 where customer_id is null and lower(email)=$2 and phone=$3', [id, email, phone]);
      A.setSession(res, id);
      return send(res, 200, { ok: true });
    }
    if (a === 'login') {
      const who = s(b.who, 120).toLowerCase().replace(/\s/g, ''), pw = String(b.password || '');
      const r = who && pw ? await q('select id,pass from customers where lower(email)=$1 or phone=$1', [who]) : { rows: [] };
      if (!r.rows.length || !A.verify(pw, r.rows[0].pass)) { await sleep(700); throw new HttpError(401, 'Wrong email/mobile or password.'); }
      A.setSession(res, r.rows[0].id);
      return send(res, 200, { ok: true });
    }
    if (a === 'logout') { A.clearSession(res); return send(res, 200, { ok: true }); }

    const cid = await A.currentCustomer(req);
    if (!cid) return send(res, 401, { ok: false, error: 'Please log in.' });

    if (a === 'me') {
      const c = (await q('select id,name,email,phone from customers where id=$1', [cid])).rows[0];
      const ad = (await q(`select ${ADDR_COLS} from addresses where customer_id=$1 order by is_default desc, id`, [cid])).rows;
      return send(res, 200, { ok: true, customer: c, addresses: ad });
    }
    if (a === 'profile_save') {
      const name = s(b.name, 80), phone = s(b.phone, 20).replace(/\s/g, '');
      if (name.length < 2) throw new HttpError(422, 'Enter your full name.');
      if (!/^[6-9]\d{9}$/.test(phone)) throw new HttpError(422, 'Enter a 10-digit mobile number.');
      try { await q('update customers set name=$1, phone=$2 where id=$3', [name, phone, cid]); }
      catch (e) { if (e && e.code === '23505') throw new HttpError(409, 'That mobile number is used by another account.'); throw e; }
      return send(res, 200, { ok: true });
    }
    if (a === 'password_change') {
      const cur = String(b.current || ''), nw = String(b.password || '');
      if (nw.length < 6 || nw.length > 72) throw new HttpError(422, 'Use a new password of 6 to 72 characters.');
      const r = await q('select pass from customers where id=$1', [cid]);
      if (!A.verify(cur, r.rows[0].pass)) { await sleep(700); throw new HttpError(401, 'Your current password is wrong.'); }
      await q('update customers set pass=$1 where id=$2', [A.hash(nw), cid]);
      return send(res, 200, { ok: true });
    }
    if (a === 'address_save') {
      const f = addressFields(b);
      const cnt = +(await q('select count(*) from addresses where customer_id=$1', [cid])).rows[0].count;
      let id = parseInt(b.id, 10) || 0;
      if (id) {
        const r = await q('update addresses set label=$1,name=$2,phone=$3,addr=$4,city=$5,state=$6,pin=$7 where id=$8 and customer_id=$9 returning id', [f.label, f.name, f.phone, f.addr, f.city, f.state, f.pin, id, cid]);
        if (!r.rowCount) throw new HttpError(404, 'Address not found.');
      } else {
        if (cnt >= 10) throw new HttpError(409, 'You can save up to 10 addresses.');
        id = (await q('insert into addresses(customer_id,label,name,phone,addr,city,state,pin,is_default) values($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id', [cid, f.label, f.name, f.phone, f.addr, f.city, f.state, f.pin, cnt === 0])).rows[0].id;
      }
      if (b.default) { await q('update addresses set is_default=(id=$1) where customer_id=$2', [id, cid]); }
      return send(res, 200, { ok: true, id });
    }
    if (a === 'address_default') {
      const r = await q('update addresses set is_default=(id=$1) where customer_id=$2 and exists(select 1 from addresses where id=$1 and customer_id=$2)', [parseInt(b.id, 10) || 0, cid]);
      if (!r.rowCount) throw new HttpError(404, 'Address not found.');
      return send(res, 200, { ok: true });
    }
    if (a === 'address_delete') {
      const r = await q('delete from addresses where id=$1 and customer_id=$2 returning is_default', [parseInt(b.id, 10) || 0, cid]);
      if (!r.rowCount) throw new HttpError(404, 'Address not found.');
      if (r.rows[0].is_default) await q('update addresses set is_default=true where id=(select id from addresses where customer_id=$1 order by id desc limit 1)', [cid]);
      return send(res, 200, { ok: true });
    }
    if (a === 'orders') {
      const r = await q('select code,status,items,subtotal,discount,shipping,total,coupon,name,addr,city,state,pin,phone,created_at from orders where customer_id=$1 order by created_at desc limit 100', [cid]);
      return send(res, 200, { ok: true, orders: r.rows });
    }
    return send(res, 400, { ok: false, error: 'Unknown action.' });
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { ok: false, error: e.message });
    console.error(e);
    return send(res, 500, { ok: false, error: 'Server error. Please try again.' });
  }
};
