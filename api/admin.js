const crypto = require('crypto');
const { put } = require('../lib/blob');
const stats = require('../lib/stats');
const { read, mutate, q, HttpError, restock, send, slugify } = require('../lib/db');

const STATUSES = ['new', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const CATS = ['Tops', 'Bottoms', 'Outerwear', 'Accessories'];
const secret = () => process.env.SESSION_SECRET || '';
const hmac = (s) => crypto.createHmac('sha256', secret()).update('admin.' + s).digest('hex');
const eq = (a, b) => { const x = crypto.createHash('sha256').update(String(a)).digest(), y = crypto.createHash('sha256').update(String(b)).digest(); return crypto.timingSafeEqual(x, y); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function authed(req) {
  const m = /(?:^|;\s*)ta=(\d+)\.([a-f0-9]+)/.exec(req.headers.cookie || '');
  if (!m || !secret()) return false;
  return Date.now() < +m[1] && eq(hmac(m[1]), m[2]);
}
function setCookie(res, val, age) {
  res.setHeader('Set-Cookie', `ta=${val}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`);
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  if (req.headers['x-admin'] !== '1') return send(res, 400, { ok: false, error: 'Bad request' });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  const a = b.action;
  try {
    if (a === 'login') {
      if (!process.env.ADMIN_PASSWORD || !secret()) return send(res, 500, { ok: false, error: 'Admin is not configured.' });
      const okU = eq(b.username || '', process.env.ADMIN_USER || 'admin'), okP = eq(b.password || '', process.env.ADMIN_PASSWORD);
      if (!(okU && okP)) { await sleep(700); return send(res, 401, { ok: false, error: 'Wrong username or password.' }); }
      const exp = Date.now() + 8 * 3600e3;
      setCookie(res, exp + '.' + hmac(String(exp)), 8 * 3600);
      return send(res, 200, { ok: true });
    }
    if (a === 'logout') { setCookie(res, '', 0); return send(res, 200, { ok: true }); }
    if (!authed(req)) return send(res, 401, { ok: false, error: 'Please log in.' });

    if (a === 'hero_get') {
      const { rows } = await q("select v from meta where k='hero'");
      let slides = null; try { slides = rows[0] ? JSON.parse(rows[0].v) : null; } catch (_) {}
      return send(res, 200, { ok: true, slides });
    }
    if (a === 'hero_save') {
      const list = Array.isArray(b.slides) ? b.slides.slice(0, 12) : [];
      const out = [];
      for (const x of list) {
        let img = String(x.img || '').trim().slice(0, 500);
        if (x.imageData) {
          const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(x.imageData);
          const buf = m ? Buffer.from(m[1], 'base64') : null;
          if (!buf || buf.length > 3.5e6 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new HttpError(422, 'Use a JPG photo under 3 MB.');
          const name = 'uploads/' + crypto.randomBytes(8).toString('hex') + '.jpg';
          await put(name, buf);
          img = '/api/img?p=' + name;
        }
        const t = (v, n) => String(v || '').trim().slice(0, n);
        const bg = /^#[0-9a-fA-F]{6}$/.test(x.bg || '') ? x.bg : '#1b1b1b';
        out.push({ on: x.on !== false, slug: t(x.slug, 60), word: t(x.word, 12).toUpperCase(), line: t(x.line, 80), sub: t(x.sub, 160), tag: t(x.tag, 60), link: t(x.link, 200), bg, img });
      }
      await q("insert into meta(k,v) values('hero',$1) on conflict(k) do update set v=excluded.v", [JSON.stringify(out)]);
      return send(res, 200, { ok: true, slides: out });
    }
    if (a === 'me') return send(res, 200, { ok: true });

    if (a === 'stats') {
      const st = await stats.read();
      const out = {};
      for (const k of Object.keys(st.days).sort().slice(-60)) { const d = st.days[k]; out[k] = { pv: d.pv, uv: d.uv.length, views: d.views, cart: d.cart, co: d.co, pages: d.pages, refs: d.refs, dev: d.dev }; }
      return send(res, 200, { ok: true, days: out });
    }
    if (a === 'orders') {
      const { doc } = await read(['orders']);
      const list = doc.orders.slice().reverse().slice(0, 300);
      return send(res, 200, { ok: true, orders: list });
    }
    if (a === 'order_update') {
      await mutate((doc) => {
        const o = doc.orders.find((x) => x.code === b.code);
        if (!o) throw new HttpError(404, 'Order not found.');
        const st = b.status;
        if (!STATUSES.includes(st)) throw new HttpError(422, 'Bad status.');
        if (st === 'cancelled' && o.status !== 'cancelled') restock(doc, o);
        if (o.status === 'cancelled' && st !== 'cancelled') for (const it of o.items) { const p = doc.products.find((x) => x.id === it.pid); if (p) p.stock = Math.max(0, p.stock - it.qty); }
        o.status = st; o.note = String(b.note || '').slice(0, 300);
      }, ['orders', 'products']);
      return send(res, 200, { ok: true });
    }
    if (a === 'products') {
      const { doc } = await read(['products']);
      return send(res, 200, { ok: true, products: doc.products.slice().sort((x, y) => x.sort - y.sort || x.id - y.id) });
    }
    if (a === 'product_save') {
      let image = String(b.image || '').trim();
      if (b.imageData) {
        const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(b.imageData);
        const buf = m ? Buffer.from(m[1], 'base64') : null;
        if (!buf || buf.length > 3.5e6 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new HttpError(422, 'Use a JPG photo under 3 MB.');
        const name = 'uploads/' + crypto.randomBytes(8).toString('hex') + '.jpg';
        await put(name, buf, { access: 'private', contentType: 'image/jpeg', addRandomSuffix: false });
        image = '/api/img?p=' + name;
      }
      const name = String(b.name || '').trim().slice(0, 120), price = parseInt(b.price, 10);
      const sizes = String(b.sizes || '').split(',').map((s) => s.trim()).filter(Boolean).join(',');
      if (!name || !(price > 0) || !sizes) throw new HttpError(422, 'Name, price and sizes are required.');
      if (!image) throw new HttpError(422, 'Add a photo.');
      const fields = {
        name, price, sizes, image,
        category: CATS.includes(b.category) ? b.category : 'Tops',
        tag: String(b.tag || '').trim().slice(0, 40),
        short_desc: String(b.short_desc || '').trim().slice(0, 200),
        long_desc: String(b.long_desc || '').trim().slice(0, 2000),
        features: String(b.features || '').trim().slice(0, 1500),
        stock: Math.max(0, parseInt(b.stock, 10) || 0),
        active: !b.hidden,
      };
      await mutate((doc) => {
        if (b.id) {
          const p = doc.products.find((x) => x.id === +b.id);
          if (!p) throw new HttpError(404, 'Product not found.');
          Object.assign(p, fields);
        } else {
          let slug = slugify(name);
          if (doc.products.some((x) => x.slug === slug)) slug += '_' + crypto.randomBytes(2).toString('hex');
          const id = Math.max(0, ...doc.products.map((x) => x.id)) + 1;
          doc.products.push({ id, slug, sort: Math.max(0, ...doc.products.map((x) => x.sort)) + 1, ...fields });
        }
      }, ['products']);
      return send(res, 200, { ok: true });
    }
    if (a === 'product_delete') {
      await mutate((doc) => {
        const i = doc.products.findIndex((x) => x.id === +b.id);
        if (i < 0) throw new HttpError(404, 'Product not found.');
        doc.products.splice(i, 1);
      }, ['products']);
      return send(res, 200, { ok: true });
    }
    if (a === 'product_visible') {
      await mutate((doc) => { const p = doc.products.find((x) => x.id === +b.id); if (p) p.active = !!b.active; }, ['products']);
      return send(res, 200, { ok: true });
    }
    if (a === 'messages') {
      const { doc } = await read(['messages']);
      return send(res, 200, { ok: true, messages: doc.messages.slice().reverse() });
    }
    if (a === 'message_done') {
      await mutate((doc) => { const m = doc.messages.find((x) => x.id === +b.id); if (m) m.handled = true; }, ['messages']);
      return send(res, 200, { ok: true });
    }
    if (a === 'coupons') {
      const { doc } = await read(['coupons']);
      return send(res, 200, { ok: true, coupons: doc.coupons });
    }
    if (a === 'coupon_save') {
      const code = String(b.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
      const pct = parseInt(b.percent, 10);
      if (!code || !(pct >= 1 && pct <= 90)) throw new HttpError(422, 'Code and a percent from 1 to 90 are required.');
      await mutate((doc) => {
        const c = doc.coupons.find((x) => x.code === code);
        if (c) { c.percent = pct; c.active = !!b.active; } else doc.coupons.push({ code, percent: pct, active: !!b.active });
      }, ['coupons']);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { ok: false, error: 'Unknown action.' });
  } catch (e) {
    if (e instanceof HttpError) return send(res, e.status, { ok: false, error: e.message });
    console.error(e);
    return send(res, 500, { ok: false, error: 'Server error.' });
  }
};
