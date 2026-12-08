
const FREE_SHIP_ABOVE = 2999, SHIP_FEE = 99;

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function seed() {
  const px = (n) => `https://images.pexels.com/photos/${n}/pexels-photo-${n}.jpeg?auto=compress&cs=tinysrgb&w=1000`;
  const P = [
    ['tee', 'Oversized Tee', 'Tops', 1299, 'Bestseller', 'Soft washed cotton tee', 'A heavyweight oversized tee with a soft washed finish and a small embroidered mark. Custom embroidery available.', '240 gsm combed cotton\nBoxy relaxed fit\nPre-washed, minimal shrinkage\nMachine wash cold', 'S,M,L,XL', px(18425197)],
    ['shirt', 'Denim Shirt', 'Tops', 2199, '', 'Soft chambray, button-down', 'Lightweight chambray shirt with a clean collar and a relaxed body. Wear it buttoned or open over a tee.', '100% cotton chambray\nRegular fit\nSingle chest pocket\nMachine wash cold', 'S,M,L,XL', px(28938765)],
    ['sweat', 'Crew Knit', 'Outerwear', 2499, 'New', 'Soft knit, relaxed fit', 'A fine-gauge crew neck knit that works on its own in mild weather or as a layer when it cools down.', 'Cotton-blend knit\nRelaxed fit\nRibbed cuffs and hem\nHand wash or gentle cycle', 'S,M,L,XL', px(31589335)],
    ['pants', 'Straight Jeans', 'Bottoms', 2799, '', 'Dark wash, straight leg', 'Dark wash jeans with a straight leg and a mid rise. Stiff at first, softer with every wear.', '12 oz stretch denim\nMid rise, straight leg\nFive-pocket styling\nWash inside out', '28,30,32,34,36', px(30710032)],
    ['jacket', 'Puffer Jacket', 'Outerwear', 5499, '', 'Lightweight, packable', 'A light quilted jacket that packs into its own pocket. Warm enough for cold mornings, slim enough to wear every day.', 'Recycled polyester fill\nWater-resistant shell\nZip front, two pockets\nWipe clean or gentle wash', 'S,M,L,XL', px(14707926)],
    ['shorts', 'Chino Shorts', 'Bottoms', 1599, '', 'Mid-length, cotton twill', 'Cotton twill shorts cut to sit just above the knee. A clean shape that works from the office to the weekend.', 'Cotton twill with light stretch\nMid-length, regular fit\nZip fly and side pockets\nMachine wash cold', '28,30,32,34,36', px(12803209)],
    ['beanie', 'Rib Beanie', 'Accessories', 899, '', 'One size, folded cuff', 'A close-fitting ribbed beanie with a folded cuff. Stretches to fit most heads.', 'Acrylic and wool blend\nOne size\nFolded cuff\nHand wash', 'One', px(7494112)],
    ['cap', 'Six-Panel Cap', 'Accessories', 799, '', 'One size, adjustable strap', 'A plain six-panel cap with a curved brim and an adjustable strap at the back.', 'Washed cotton twill\nOne size, adjustable\nPre-curved brim\nSpot clean', 'One', px(19305440)],
    ['hoodie', 'Everyday Hoodie', 'Outerwear', 2299, 'New', 'Heavy fleece, relaxed fit', 'A soft brushed-fleece hoodie with a roomy hood and a relaxed fit. Easy to layer, easy to live in.', '320 gsm cotton fleece\nRelaxed fit\nKangaroo pocket\nMachine wash cold', 'S,M,L,XL', px(30095401)],
    ['denim_jacket', 'Denim Jacket', 'Outerwear', 3299, '', 'Washed denim, classic fit', 'A classic washed denim jacket with a straight cut and sturdy buttons. Gets better with every wear.', '100% cotton denim\nClassic fit\nChest and side pockets\nWash inside out', 'S,M,L,XL', px(4258605)],
    ['cb_hoodie', 'Colour-Block Hoodie', 'Outerwear', 2699, 'New', 'Bold two-tone hoodie', 'A hoodie with bold colour-block panels for a street look. Warm, soft inside and easy to style.', 'Cotton-blend fleece\nRegular fit\nPanelled colour block\nMachine wash cold', 'S,M,L,XL', px(6189026)],
    ['white_tee', 'Classic White Tee', 'Tops', 999, '', 'Everyday crew neck', 'A clean white crew neck tee in soft combed cotton. The one you will reach for every day.', '180 gsm combed cotton\nRegular fit\nRibbed crew neck\nMachine wash cold', 'S,M,L,XL', px(17858295)],
    ['quilted', 'Quilted Jacket', 'Outerwear', 4999, '', 'Warm, light, stone colour', 'A light quilted jacket in a soft stone colour. Warm without the bulk, easy to wear over a tee or a shirt.', 'Recycled polyester fill\nWater-resistant shell\nStand collar, zip front\nWipe clean or gentle wash', 'S,M,L,XL', px(31824127)],
    ['tapered', 'Tapered Jeans', 'Bottoms', 2499, '', 'Light wash, tapered leg', 'Light wash jeans with a tapered leg and a comfortable mid rise. Pairs well with sneakers and a clean tee.', '11 oz stretch denim\nMid rise, tapered leg\nFive-pocket styling\nWash inside out', '28,30,32,34,36', px(9775671)],
  ];
  return {
    seq: { product: P.length, message: 0 },
    products: P.map((r, i) => ({ id: i + 1, slug: r[0], name: r[1], category: r[2], price: r[3], tag: r[4], short_desc: r[5], long_desc: r[6], features: r[7], sizes: r[8], stock: 20, image: r[9], active: true, sort: i })),
    orders: [],
    messages: [],
    coupons: [{ code: 'THREAD10', percent: 10, active: true }],
  };
}


// One-time upgrade: refresh the built-in products' photos and add new ones, keeping the owner's own products.
function migrate(doc) {
  if ((doc.v || 0) >= 2) return doc;
  for (const s of seed().products) {
    const p = doc.products.find((x) => x.slug === s.slug);
    if (p) {
      if (s.id <= 8) { p.image = s.image; p.short_desc = s.short_desc; p.long_desc = s.long_desc; p.features = s.features; }
    } else {
      const id = Math.max(0, ...doc.products.map((x) => x.id)) + 1;
      doc.products.push({ ...s, id, sort: Math.max(0, ...doc.products.map((x) => x.sort)) + 1 });
    }
  }
  doc.v = 2;
  return doc;
}


// ---------- Cloudflare D1 (SQLite) ----------
// The rest of the code was written for Postgres ($1 placeholders, rows/rowCount results), so this layer keeps that shape.
const T = {
  products: { key: 'id', order: 'sort, id', cols: ['id', 'slug', 'name', 'category', 'price', 'tag', 'short_desc', 'long_desc', 'features', 'sizes', 'stock', 'image', 'active', 'sort'] },
  orders: { key: 'code', order: 'created_at, code', json: ['items'], cols: ['code', 'customer_id', 'name', 'email', 'phone', 'addr', 'city', 'state', 'pin', 'pay', 'status', 'items', 'subtotal', 'discount', 'shipping', 'total', 'coupon', 'note', 'created_at'] },
  messages: { key: 'id', order: 'id', cols: ['id', 'kind', 'name', 'email', 'body', 'created_at', 'handled'] },
  coupons: { key: 'code', order: 'code', cols: ['code', 'percent', 'active'] },
};
const ALL = Object.keys(T);
const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

const SCHEMA = [
  "create table if not exists products(id integer primary key, slug text unique not null, name text not null, category text not null default 'Tops', price integer not null, tag text default '', short_desc text default '', long_desc text default '', features text default '', sizes text not null, stock integer not null default 0, image text not null default '', active integer not null default 1, sort integer not null default 0)",
  `create table if not exists customers(id integer primary key autoincrement, name text not null, email text unique not null, phone text unique not null, pass text not null, created_at text not null default (${NOW}))`,
  `create table if not exists addresses(id integer primary key autoincrement, customer_id integer not null references customers(id) on delete cascade, label text default 'Home', name text not null, phone text not null, addr text not null, city text not null, state text not null, pin text not null, is_default integer not null default 0, created_at text not null default (${NOW}))`,
  'create index if not exists addresses_customer on addresses(customer_id)',
  `create table if not exists orders(code text primary key, customer_id integer references customers(id) on delete set null, name text, email text, phone text, addr text, city text, state text, pin text, pay text default 'cod', status text default 'new', items text not null default '[]', subtotal integer, discount integer, shipping integer, total integer, coupon text default '', note text default '', created_at text not null default (${NOW}))`,
  'create index if not exists orders_customer on orders(customer_id, created_at desc)',
  `create table if not exists messages(id integer primary key, kind text, name text, email text, body text, created_at text not null default (${NOW}), handled integer not null default 0)`,
  'create table if not exists coupons(code text primary key, percent integer not null, active integer not null default 1)',
  'create table if not exists meta(k text primary key, v text)',
  'create table if not exists _guard(x integer not null)',
  'create table if not exists stats(day text primary key, data text not null)',
  `create table if not exists images(name text primary key, b64 text not null, created_at text not null default (${NOW}))`,
];

let DB = null, ready = null;
const bind = (d) => { DB = d; };
const getDB = () => { if (!DB) throw new Error('D1 database binding "DB" is missing'); return DB; };

// Postgres -> SQLite: numbered placeholders, no casts, now(), count(*) column name.
const sqlite = (text) => String(text)
  .replace(/\$(\d+)/g, '?$1')
  .replace(/::(jsonb|json|bigint|int|text)\b/g, '')
  .replace(/\bnow\(\)/g, NOW)
  .replace(/count\(\*\)(?!\s+as\b)/gi, 'count(*) as count');
const param = (v) => (v === undefined ? null : v === true ? 1 : v === false ? 0 : v);
const BOOL = new Set(['active', 'handled', 'is_default']);
const JSONC = new Set(['items', 'data']);
const fixRow = (r) => {
  const o = {};
  for (const k of Object.keys(r)) {
    let v = r[k];
    if (BOOL.has(k) && typeof v === 'number') v = v !== 0;
    else if (JSONC.has(k) && typeof v === 'string' && /^[\[{]/.test(v)) { try { v = JSON.parse(v); } catch (_) {} }
    o[k] = v;
  }
  return o;
};
const stmt = (text, params) => getDB().prepare(sqlite(text)).bind(...(params || []).map(param));
const shape = (r) => { const rows = (r.results || []).map(fixRow); return { rows, rowCount: rows.length || (r.meta && r.meta.changes) || 0 }; };

async function init() {
  if (!ready) {
    ready = (async () => {
      const d = getDB();
      await d.batch(SCHEMA.map((x) => d.prepare(x)));
      const done = await d.prepare("select 1 from meta where k='imported'").all();
      if (!done.results.length) {
        const doc = seed();
        const cols = (t) => T[t].cols;
        const st = [];
        for (const t of ['products', 'coupons']) for (const r of doc[t]) st.push(upsertStmt(t, r));
        st.push(d.prepare("insert into meta(k,v) values('imported', " + NOW + ") on conflict(k) do nothing"));
        st.push(d.prepare("insert into meta(k,v) values('ver','0') on conflict(k) do nothing"));
        await d.batch(st);
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

const sig = (t, o) => JSON.stringify(T[t].cols.map((c) => (o[c] === undefined ? null : o[c])));
const vals = (t, o) => T[t].cols.map((c) => { let v = o[c]; if (v === undefined) v = null; if (T[t].json && T[t].json.includes(c)) v = JSON.stringify(v || []); return param(v); });
function upsertStmt(t, o) {
  const cols = T[t].cols, k = T[t].key;
  const sets = cols.filter((x) => x !== k).map((x) => x + '=excluded.' + x).join(',');
  return getDB().prepare(`insert into ${t}(${cols.join(',')}) values(${cols.map((_, i) => '?' + (i + 1)).join(',')}) on conflict(${k}) do update set ${sets}`).bind(...vals(t, o));
}
async function loadAll(tables) {
  const res = await getDB().batch(tables.map((t) => getDB().prepare(`select ${T[t].cols.join(',')} from ${t} order by ${T[t].order}`)));
  const out = {};
  tables.forEach((t, i) => { out[t] = res[i].results.map((r) => { const o = fixRow(r); return o; }); });
  return out;
}

async function q(text, params) {
  await init();
  try { return shape(await stmt(text, params).all()); }
  catch (e) { if (/UNIQUE constraint failed/i.test(String(e && e.message))) e.code = '23505'; throw e; }
}

async function read(tables) {
  await init();
  tables = tables || ALL;
  const doc = { seq: { message: 0, product: 0 }, v: 2 };
  for (const t of ALL) doc[t] = [];
  Object.assign(doc, await loadAll(tables));
  if (tables.includes('messages')) doc.seq.message = Math.max(0, ...doc.messages.map((m) => m.id));
  return { doc, etag: null, exists: true };
}

// Runs fn(doc) and saves only the rows that changed, all in one atomic batch.
// D1 has no open transactions, so a version number in "meta" guards against two writers: if someone else saved
// in between, the guard fails, nothing is written, and fn runs again on fresh data.
async function mutate(fn, tables) {
  await init();
  tables = tables || ALL;
  const d = getDB();
  for (let attempt = 0; attempt < 6; attempt++) {
    const ver = (await d.prepare("select v from meta where k='ver'").all()).results[0];
    const v0 = ver ? String(ver.v) : '0';
    const doc = { seq: { message: 0, product: 0 }, v: 2 }, orig = {};
    for (const t of ALL) { doc[t] = []; orig[t] = null; }
    const loaded = await loadAll(tables);
    for (const t of tables) { doc[t] = loaded[t]; orig[t] = new Map(doc[t].map((r) => [r[T[t].key], sig(t, r)])); }
    if (tables.includes('messages')) doc.seq.message = Math.max(0, ...doc.messages.map((m) => m.id));
    const out = await fn(doc);
    const st = [];
    for (const t of ALL) {
      const k = T[t].key, o = orig[t], seen = new Set();
      for (const r of doc[t]) {
        seen.add(r[k]);
        if (!o || !o.has(r[k]) || o.get(r[k]) !== sig(t, r)) st.push(upsertStmt(t, r));
      }
      if (o) for (const key of o.keys()) if (!seen.has(key)) st.push(d.prepare(`delete from ${t} where ${k}=?1`).bind(key));
    }
    if (!st.length) return out;
    try {
      await d.batch([
        d.prepare("insert into _guard(x) select null where coalesce((select v from meta where k='ver'),'0') <> ?1").bind(v0),
        ...st,
        d.prepare("insert into meta(k,v) values('ver',?1) on conflict(k) do update set v=?1").bind(String(+v0 + 1)),
      ]);
      return out;
    } catch (e) {
      if (!/NOT NULL|_guard/i.test(String(e && e.message))) throw e;
    }
  }
  throw new HttpError(409, 'The shop is busy. Please try again.');
}

function couponPercent(doc, code) {
  code = String(code || '').trim().toUpperCase();
  const c = doc.coupons.find((x) => x.code === code && x.active);
  return c ? c.percent : 0;
}
function calcTotals(sub, pct) {
  const disc = Math.round((sub * pct) / 100), net = sub - disc;
  const ship = net === 0 || net >= FREE_SHIP_ABOVE ? 0 : SHIP_FEE;
  return { sub, disc, ship, total: net + ship };
}
function productToApi(p) {
  let tag = p.tag || '';
  if (p.stock < 1) tag = 'Sold out'; else if (p.stock <= 5 && !tag) tag = 'Low stock';
  const lines = (s, sep) => String(s || '').split(sep).map((x) => x.trim()).filter(Boolean);
  return { id: p.id, slug: p.slug, n: p.name, c: p.category, p: p.price, tag, d: p.short_desc, long: p.long_desc, f: lines(p.features, '\n'), sizes: lines(p.sizes, ','), img: p.image, stock: p.stock };
}
function restock(doc, order) {
  for (const it of order.items) { const p = doc.products.find((x) => x.id === it.pid); if (p) p.stock += it.qty; }
}
function send(res, code, data) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (!res.getHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(data));
}
function slugify(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'item'; }

module.exports = { read, mutate, q, bind, HttpError, couponPercent, calcTotals, productToApi, restock, send, slugify };
