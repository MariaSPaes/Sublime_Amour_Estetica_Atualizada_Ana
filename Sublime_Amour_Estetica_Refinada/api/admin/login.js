'use strict';

const { checkPassword, consumeLoginAttempt, resetLoginAttempts, setSessionCookie } = require('../lib/admin-auth');
const { methodNotAllowed, readJson, sendJson } = require('../lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const payload = await readJson(req, 8 * 1024);
    const limit = consumeLoginAttempt(req);
    if (!limit.ok) return sendJson(res, limit.status, { error: limit.error });
    const result = checkPassword(String(payload.password || ''));
    if (!result.ok) return sendJson(res, result.status, { error: result.error });
    resetLoginAttempts(req);
    setSessionCookie(req, res);
    return sendJson(res, 200, { ok: true });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
