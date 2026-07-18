'use strict';

const crypto = require('crypto');
const { sendJson } = require('./http');

const COOKIE_NAME = 'sa_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 12;
const MIN_SECRET_LENGTH = 32;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 6;
const loginAttempts = new Map();

function adminConfig() {
  const password = process.env.ADMIN_PASSWORD || process.env.SUBLIME_ADMIN_PASSWORD || '';
  const secret = process.env.ADMIN_SESSION_SECRET || process.env.SUBLIME_ADMIN_SESSION_SECRET || '';
  const configured = password.length >= MIN_PASSWORD_LENGTH && secret.length >= MIN_SECRET_LENGTH;
  return { configured, password, secret };
}

function parseCookies(req) {
  return Object.fromEntries(String(req.headers.cookie || '')
    .split(';')
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => {
      const index = part.indexOf('=');
      if (index === -1) return null;
      return [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
    })
    .filter(Boolean));
}

function clientKey(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

function consumeLoginAttempt(req) {
  const key = clientKey(req);
  const now = Date.now();
  const current = loginAttempts.get(key);
  const record = current && current.expiresAt > now
    ? current
    : { count: 0, expiresAt: now + LOGIN_WINDOW_MS };
  record.count += 1;
  loginAttempts.set(key, record);
  if (record.count > MAX_LOGIN_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.'
    };
  }
  return { ok: true };
}

function resetLoginAttempts(req) {
  loginAttempts.delete(clientKey(req));
}

function sign(value, secret) {
  return crypto.createHmac('sha256', secret).update(value).digest('base64url');
}

function timingSafeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function makeSession() {
  const { secret } = adminConfig();
  const payload = JSON.stringify({
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(16).toString('base64url')
  });
  const body = Buffer.from(payload).toString('base64url');
  return `${body}.${sign(body, secret)}`;
}

function verifySession(token) {
  const { configured, secret } = adminConfig();
  if (!configured || !token) return false;
  const [body, signature] = String(token).split('.');
  if (!body || !signature || !timingSafeEqual(signature, sign(body, secret))) return false;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return Number(payload.exp) > Date.now();
  } catch {
    return false;
  }
}

function cookieOptions(req, maxAge = SESSION_TTL_MS / 1000) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  return [
    `${COOKIE_NAME}=${maxAge ? encodeURIComponent(makeSession()) : ''}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Strict',
    'Priority=High',
    `Max-Age=${Math.floor(maxAge)}`,
    secure ? 'Secure' : ''
  ].filter(Boolean).join('; ');
}

function setSessionCookie(req, res) {
  res.setHeader('Set-Cookie', cookieOptions(req));
}

function clearSessionCookie(req, res) {
  res.setHeader('Set-Cookie', cookieOptions(req, 0));
}

function checkPassword(password) {
  const { configured, password: expected } = adminConfig();
  if (!configured) {
    return {
      ok: false,
      status: 503,
      error: `Configure uma senha com pelo menos ${MIN_PASSWORD_LENGTH} caracteres e um segredo com pelo menos ${MIN_SECRET_LENGTH} caracteres.`
    };
  }
  return timingSafeEqual(password || '', expected)
    ? { ok: true }
    : { ok: false, status: 401, error: 'Senha incorreta.' };
}

function requireAdmin(req, res) {
  const { configured } = adminConfig();
  if (!configured) {
    sendJson(res, 503, { error: `Configure ADMIN_PASSWORD e ADMIN_SESSION_SECRET fortes no servidor.` });
    return false;
  }

  const token = parseCookies(req)[COOKIE_NAME];
  if (!verifySession(token)) {
    sendJson(res, 401, { error: 'Sessao administrativa expirada.' });
    return false;
  }

  if (!['GET', 'HEAD'].includes(req.method) && req.headers['x-admin-action'] !== '1') {
    sendJson(res, 403, { error: 'Acao administrativa bloqueada.' });
    return false;
  }

  return true;
}

module.exports = {
  checkPassword,
  clearSessionCookie,
  consumeLoginAttempt,
  requireAdmin,
  resetLoginAttempts,
  setSessionCookie
};
