// PLACEHOLDER: replace with the real api/admin.js from the old site (see README). Until then the admin API is off.
const { send } = require('../lib/db');
module.exports = async (req, res) => send(res, 503, { ok: false, error: 'Admin API not installed yet.' });
