'use strict';

const { clearSessionCookie } = require('../lib/admin-auth');
const { methodNotAllowed, sendJson } = require('../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (req.headers['x-admin-action'] !== '1') return sendJson(res, 403, { error: 'Acao administrativa bloqueada.' });
  clearSessionCookie(req, res);
  return sendJson(res, 200, { ok: true });
};
