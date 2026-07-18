'use strict';

const crypto = require('crypto');
const { methodNotAllowed, readJson, sendJson } = require('../lib/http');
const { rateLimit } = require('../lib/rate-limit');

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const limit = rateLimit(req, { keyPrefix: 'upload-presign', max: 40 });
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfter));
    return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.' });
  }

  try {
    const payload = await readJson(req);
    const mimeType = String(payload.mimeType || '');
    const size = Number(payload.size) || 0;
    if (!ALLOWED_TYPES.has(mimeType)) return sendJson(res, 400, { error: 'Formato de imagem invalido.' });
    if (size < 1 || size > MAX_UPLOAD_BYTES) return sendJson(res, 400, { error: 'Imagem fora do limite permitido.' });

    const uploadToken = crypto.randomBytes(24).toString('base64url');
    return sendJson(res, 200, {
      uploadToken,
      expiresInSeconds: 900,
      maxUploadBytes: MAX_UPLOAD_BYTES,
      allowedMimeTypes: [...ALLOWED_TYPES],
      status: process.env.UPLOAD_PROVIDER_URL ? 'provider_required' : 'whatsapp_after_order',
      message: process.env.UPLOAD_PROVIDER_URL
        ? 'Configure o prestador de armazenamento para gerar URL assinada.'
        : 'Imagem validada para envio manual por WhatsApp apos criar a encomenda.'
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
