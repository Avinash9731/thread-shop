const { Pool } = require('@neondatabase/serverless');
const { get } = require('./blob');
const day = (t) => new Date((t || Date.now()) + 19800000).toISOString().slice(0, 10);
const blank = () => ({ pv: 0, uv: [], views: {}, cart: {}, co: 0, pages: {}, refs: {}, dev: {} });
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

let pool = null, ready = null;
function getPool() {
  if (!pool) {
    pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2, idleTimeoutMillis: 10000, connectionTimeoutMillis: 8000 });
    pool.on('error', (e) => console.error('pg stats pool', e.message));
    try { console.log('dbregion', new URL(process.env.DATABASE_URL).hostname.split('.').slice(1, 3).join('.')); } catch (_) {}
  }
  return pool;
}
// Creates the table and copies the old Blob stats in once.
function init() {
  if (!ready) {
    ready = (async () => {
      await require('./db').q('select 1');
      const p = getPool();
      await p.query('create table if not exists stats(day text primary key, data jsonb not null)');
      const m = await p.query("select 1 from meta where k='stats_imported'");
      if (!m.rowCount) {
        try {
          const r = await get('thread/stats.json', { access: 'private', useCache: false });
          if (r && r.stream) {
            const old = JSON.parse(await new Response(r.stream).text());
            for (const k of Object.keys(old.days || {})) await p.query('insert into stats(day,data) values($1,$2) on conflict do nothing', [k, JSON.stringify(old.days[k])]);
          }
        } catch (e) { if (!(e && e.name === 'BlobNotFoundError') && process.env.BLOB_READ_WRITE_TOKEN) throw e; }
        await p.query("insert into meta(k,v) values('stats_imported',now()::text) on conflict do nothing");
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}
async function read() {
  await init();
  const { rows } = await getPool().query('select day,data from stats order by day desc limit 120');
  const days = {};
  for (const r of rows) days[r.day] = r.data;
  return { days };
}
async function record(ev) {
  await init();
  const k = day(), c = await getPool().connect();
  try {
    await c.query('begin');
    await c.query('insert into stats(day,data) values($1,$2) on conflict do nothing', [k, JSON.stringify(blank())]);
    const { rows } = await c.query('select data from stats where day=$1 for update', [k]);
    const d = rows[0].data;
    const v = String(ev.v).slice(0, 12);
    const isNew = !d.uv.includes(v);
    if (isNew && d.uv.length < 4000) d.uv.push(v);
    if (ev.k === 'pv') {
      d.pv++; inc(d.pages, ev.p);
      if (isNew) { inc(d.refs, ev.ref || 'Direct'); inc(d.dev, ev.dev); }
    } else if (ev.k === 'view') inc(d.views, ev.s);
    else if (ev.k === 'cart') inc(d.cart, ev.s);
    else if (ev.k === 'checkout') d.co++;
    await c.query('update stats set data=$2 where day=$1', [k, JSON.stringify(d)]);
    await c.query('commit');
  } catch (e) { try { await c.query('rollback'); } catch (_) {} throw e; }
  finally { c.release(); }
}
module.exports = { read, record };

module.exports.__done = async () => { const p = pool; pool = null; if (p) { try { await p.end(); } catch (_) {} } };
