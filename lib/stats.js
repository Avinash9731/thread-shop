const db = require('./db');
const day = (t) => new Date((t || Date.now()) + 19800000).toISOString().slice(0, 10);
const blank = () => ({ pv: 0, uv: [], views: {}, cart: {}, co: 0, pages: {}, refs: {}, dev: {} });
const inc = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };


async function read() {
  const { rows } = await db.q('select day,data from stats order by day desc limit 120');
  const days = {};
  for (const r of rows) days[r.day] = r.data;
  return { days };
}
// Read-modify-write with a compare-and-swap, so two visitors at the same moment do not overwrite each other.
async function record(ev) {
  const k = day();
  for (let i = 0; i < 4; i++) {
    await db.q('insert into stats(day,data) values($1,$2) on conflict(day) do nothing', [k, JSON.stringify(blank())]);
    const cur = (await db.q('select data from stats where day=$1', [k])).rows[0];
    const before = JSON.stringify(cur.data);
    const d = JSON.parse(before);
    const v = String(ev.v).slice(0, 12);
    const isNew = !d.uv.includes(v);
    if (isNew && d.uv.length < 4000) d.uv.push(v);
    if (ev.k === 'pv') {
      d.pv++; inc(d.pages, ev.p);
      if (isNew) { inc(d.refs, ev.ref || 'Direct'); inc(d.dev, ev.dev); }
    } else if (ev.k === 'view') inc(d.views, ev.s);
    else if (ev.k === 'cart') inc(d.cart, ev.s);
    else if (ev.k === 'checkout') d.co++;
    const r = await db.q('update stats set data=$2 where day=$1 and data=$3', [k, JSON.stringify(d), before]);
    if (r.rowCount) return;
  }
}
module.exports = { read, record };
