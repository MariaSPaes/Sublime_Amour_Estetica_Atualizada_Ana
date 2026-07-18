'use strict';

const crypto = require('crypto');

const state = globalThis.__sublimeStore || { orders: new Map(), idempotency: new Map() };
globalThis.__sublimeStore = state;

function makePublicToken() {
  return crypto.randomBytes(18).toString('base64url');
}

function orderNumber() {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `SA-${date}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function saveOrder(order) {
  state.orders.set(order.publicToken, order);
  state.orders.set(order.orderId, order);
  if (order.clientRequestId) state.idempotency.set(order.clientRequestId, order.orderId);
  return order;
}

function findOrder(token) {
  return state.orders.get(String(token || '')) || null;
}

function findByIdempotency(clientRequestId) {
  const orderId = state.idempotency.get(String(clientRequestId || ''));
  return orderId ? findOrder(orderId) : null;
}

function updateOrder(token, patch) {
  const order = findOrder(token);
  if (!order) return null;
  Object.assign(order, patch, { updatedAt: new Date().toISOString() });
  state.orders.set(order.publicToken, order);
  state.orders.set(order.orderId, order);
  return order;
}

module.exports = {
  findByIdempotency,
  findOrder,
  makePublicToken,
  orderNumber,
  saveOrder,
  updateOrder
};
