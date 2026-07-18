'use strict';

const { methodNotAllowed, sendJson } = require('../lib/http');
const { findOrder } = require('../lib/store');

function getToken(req) {
  if (req.query?.publicToken) return req.query.publicToken;
  const parts = String(req.url || '').split('?')[0].split('/').filter(Boolean);
  return parts[parts.length - 1];
}

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  const order = findOrder(getToken(req));
  if (!order) return sendJson(res, 404, { error: 'Encomenda nao encontrada.' });

  return sendJson(res, 200, {
    orderId: order.orderId,
    status: order.status,
    createdAt: order.createdAt,
    currency: order.currency,
    totals: order.totals,
    payment: order.payment,
    fulfillment: order.fulfillment,
    campaigns: order.campaigns,
    items: order.items.map(item => ({
      slug: item.slug,
      name: item.name,
      qty: item.qty,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      priceStatus: item.priceStatus
    }))
  });
};
