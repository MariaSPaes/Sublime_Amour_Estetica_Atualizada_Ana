'use strict';

const { listProducts } = require('./lib/product-store');
const { methodNotAllowed, sendJson } = require('./lib/http');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') return methodNotAllowed(res, ['GET']);
  return sendJson(res, 200, { products: listProducts({ includeInactive: false }) });
};
