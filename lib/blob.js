// Product photos live in D1 (table "images", base64 text). Replaces @vercel/blob.
const db = require('./db');
async function put(name, buf) {
  const b64 = Buffer.from(buf).toString('base64');
  await db.q('insert into images(name,b64) values($1,$2) on conflict(name) do update set b64=excluded.b64', [name, b64]);
  return { pathname: name, url: '/api/img?p=' + name };
}
async function get(name) {
  const { rows } = await db.q('select b64 from images where name=$1', [name]);
  if (!rows.length) { const e = new Error('not found'); e.name = 'BlobNotFoundError'; throw e; }
  const buffer = Buffer.from(rows[0].b64, 'base64');
  return { buffer, stream: new Blob([buffer]).stream() };
}
module.exports = { put, get };
