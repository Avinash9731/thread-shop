const { get, put } = require('../lib/blob');
// Serves uploaded product photos. Photos that were uploaded before the move are copied over from the old site on first view.
module.exports = async (req, res) => {
  const p = String((req.query && req.query.p) || '');
  if (!/^uploads\/[a-f0-9]{16}\.jpg$/.test(p)) { res.statusCode = 404; return res.end('Not found'); }
  try {
    let buf;
    try { buf = (await get(p)).buffer; }
    catch (e) {
      if (!(e && e.name === 'BlobNotFoundError')) throw e;
      const origin = process.env.LEGACY_ORIGIN || 'https://mono-clothing.vercel.app';
      const r = await fetch(origin + '/api/img?p=' + encodeURIComponent(p));
      if (!r.ok) { res.statusCode = 404; return res.end('Not found'); }
      buf = Buffer.from(await r.arrayBuffer());
      await put(p, buf);
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.end(buf);
  } catch (e) { res.statusCode = 404; res.end('Not found'); }
};
