'use strict';

const crypto = require('crypto');
const { methodNotAllowed, readJson, sendJson } = require('../lib/http');
const { updateOrder } = require('../lib/store');

function verifySignature(req, rawBody) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return false;
  const signature = req.headers['x-payment-signature'];
  if (!signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const given = Buffer.from(String(signature));
  const expectedBuffer = Buffer.from(expected);
  return given.length === expectedBuffer.length && crypto.timingSafeEqual(given, expectedBuffer);
}

function readRaw(req, limit = 128 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let body = '';
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Pedido demasiado grande.'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const rawBody = req.body && typeof req.body === 'object' ? JSON.stringify(req.body) : await readRaw(req);
    if (!verifySignature(req, rawBody)) return sendJson(res, 401, { error: 'Webhook sem assinatura valida.' });

    const payload = req.body && typeof req.body === 'object' ? req.body : JSON.parse(rawBody);
    const order = updateOrder(payload.orderId, {
      status: payload.status === 'paid' ? 'PAID_AWAITING_PRODUCTION' : 'PAYMENT_UPDATED',
      payment: {
        method: 'MBWAY',
        provider: 'MB WAY',
        status: String(payload.status || 'updated').toUpperCase(),
        providerReference: String(payload.reference || '')
      }
    });
    if (!order) return sendJson(res, 404, { error: 'Encomenda nao encontrada.' });
    return sendJson(res, 200, { ok: true, orderId: order.orderId, status: order.status });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Webhook invalido.' });
  }
};
