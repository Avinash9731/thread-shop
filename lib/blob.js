// Replacement for @vercel/blob: product photos live in Postgres (table "images").
const db = { q: (...a) => require('./db').q(...a) };
let ready = null;
function init() {
  if (!ready) ready = db.q('create table if not exists images(name text primary key, data bytea not null, created_at timestamptz not null default now())').catch((e) => { ready = null; throw e; });
  return ready;
}
async function put(name, buf) {
  await init();
  await db.q('insert into images(name,data) values($1,$2) on conflict(name) do update set data=excluded.data', [name, Buffer.from(buf)]);
  return { pathname: name, url: '/api/img?p=' + name };
}
async function get(name) {
  await init();
  const { rows } = await db.q('select data from images where name=$1', [name]);
  if (!rows.length) { const e = new Error('not found'); e.name = 'BlobNotFoundError'; throw e; }
  const buffer = Buffer.from(rows[0].data);
  return { buffer, stream: new Blob([buffer]).stream() };
}
module.exports = { put, get };
