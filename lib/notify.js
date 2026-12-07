// Sends an alert to the shop owner. Configure any of these in Vercel env vars:
//   Telegram: TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID
//   WhatsApp (CallMeBot): WHATSAPP_PHONE (with country code, e.g. 919876543210) + CALLMEBOT_KEY
async function post(url, opts) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 4000);
  try { await fetch(url, { ...opts, signal: c.signal }); }
  catch (e) { console.error('notify failed', e.message); }
  finally { clearTimeout(t); }
}
async function notify(text) {
  const { TELEGRAM_BOT_TOKEN: tk, TELEGRAM_CHAT_ID: ch, WHATSAPP_PHONE: ph, CALLMEBOT_KEY: key } = process.env;
  const jobs = [];
  if (tk && ch) jobs.push(post('https://api.telegram.org/bot' + tk + '/sendMessage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: ch, text }) }));
  if (ph && key) jobs.push(post('https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(ph) + '&text=' + encodeURIComponent(text) + '&apikey=' + encodeURIComponent(key), {}));
  await Promise.all(jobs);
}
module.exports = { notify };
