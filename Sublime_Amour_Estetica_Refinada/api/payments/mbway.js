'use strict';

const { methodNotAllowed, readJson, sendJson } = require('../lib/http');
const { isPortugueseMobile, normalizePhone } = require('../lib/portugal');
const { findOrder, updateOrder } = require('../lib/store');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);

  try {
    const payload = await readJson(req);
    const order = findOrder(payload.orderId || payload.publicToken);
    if (!order) return sendJson(res, 404, { error: 'Encomenda nao encontrada.' });
    if (!order.totals.totalKnown) return sendJson(res, 409, { error: 'O total ainda precisa de confirmacao manual.' });

    const phone = normalizePhone(payload.phone || order.customer.phone);
    if (!isPortugueseMobile(phone)) return sendJson(res, 400, { error: 'Telemovel MB WAY invalido.' });

    if (!process.env.MBWAY_PROVIDER_URL || !process.env.MBWAY_API_KEY) {
      updateOrder(order.orderId, {
        payment: { ...order.payment, status: 'PENDING_MANUAL_MBWAY', mbwayPhone: phone }
      });
      return sendJson(res, 202, {
        orderId: order.orderId,
        paymentStatus: 'PENDING_MANUAL_MBWAY',
        message: 'Pedido MB WAY registado para confirmacao manual.'
      });
    }

    const providerResponse = await fetch(process.env.MBWAY_PROVIDER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.MBWAY_API_KEY}`
      },
      body: JSON.stringify({
        orderId: order.orderId,
        amount: order.totals.estimatedTotal,
        currency: order.currency,
        phone
      })
    });
    const provider = await providerResponse.json().catch(() => ({}));
    if (!providerResponse.ok) return sendJson(res, 502, { error: 'O prestador MB WAY recusou o pedido.' });

    updateOrder(order.orderId, {
      payment: {
        ...order.payment,
        status: 'PENDING_CUSTOMER_APPROVAL',
        providerReference: provider.reference || provider.id || ''
      }
    });
    return sendJson(res, 200, {
      orderId: order.orderId,
      paymentStatus: 'PENDING_CUSTOMER_APPROVAL',
      providerReference: provider.reference || provider.id || ''
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
