'use strict';

const buckets = new Map();

function clientIp(req) {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

function rateLimit(req, { keyPrefix = 'default', windowMs = 15 * 60 * 1000, max = 30 } = {}) {
  const now = Date.now();
  const key = `${keyPrefix}:${clientIp(req)}`;
  const current = buckets.get(key);
  const record = current && current.expiresAt > now
    ? current
    : { count: 0, expiresAt: now + windowMs };

  record.count += 1;
  buckets.set(key, record);

  if (record.count > max) {
    return {
      ok: false,
      retryAfter: Math.max(1, Math.ceil((record.expiresAt - now) / 1000))
    };
  }

  return { ok: true };
}

module.exports = { rateLimit };
