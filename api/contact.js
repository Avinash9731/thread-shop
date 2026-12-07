const { mutate, send } = require('../lib/db');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  if (b.website) return send(res, 200, { ok: true });
  const kind = b.kind === 'subscribe' ? 'subscribe' : 'contact';
  const name = String(b.name || '').trim().slice(0, 80);
  const email = String(b.email || '').trim().slice(0, 120);
  const message = String(b.message || '').trim().slice(0, 2000);
  if (!/^\S+@\S+\.\S+$/.test(email)) return send(res, 422, { ok: false, error: 'Enter a valid email address.' });
  if (kind === 'contact' && (name.length < 2 || message.length < 10)) return send(res, 422, { ok: false, error: 'Please fill in all fields.' });
  try {
    const out = await mutate((doc) => {
      const hourAgo = Date.now() - 3600e3;
      if (doc.messages.filter((m) => m.email === email && Date.parse(m.created_at) > hourAgo).length >= 5) return false;
      doc.messages.push({ id: ++doc.seq.message, kind, name, email, body: message, created_at: new Date().toISOString(), handled: false });
      if (doc.messages.length > 500) doc.messages.splice(0, doc.messages.length - 500);
      return true;
    });
    if (!out) return send(res, 429, { ok: false, error: 'Too many messages. Try again later.' });
    send(res, 200, { ok: true });
  } catch (e) {
    console.error(e);
    send(res, 500, { ok: false, error: 'Could not send. Please try again.' });
  }
};
