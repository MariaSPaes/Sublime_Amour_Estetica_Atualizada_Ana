'use strict';

const { requireAdmin } = require('../lib/admin-auth');
const { createProduct, listProducts } = require('../lib/product-store');
const { methodNotAllowed, readJson, sendJson } = require('../lib/http');

module.exports = async function handler(req, res) {
  if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed(res, ['GET', 'POST']);
  if (!requireAdmin(req, res)) return;

  try {
    if (req.method === 'GET') return sendJson(res, 200, { products: listProducts() });
    const product = createProduct(await readJson(req));
    return sendJson(res, 201, { product });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
