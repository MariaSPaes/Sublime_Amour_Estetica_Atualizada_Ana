'use strict';

const { requireAdmin } = require('../../lib/admin-auth');
const { deleteProduct, updateProduct } = require('../../lib/product-store');
const { methodNotAllowed, readJson, sendJson } = require('../../lib/http');

function slugFromRequest(req) {
  return req.query?.slug || req.url.split('/').pop().split('?')[0];
}

module.exports = async function handler(req, res) {
  if (!['PUT', 'DELETE'].includes(req.method)) return methodNotAllowed(res, ['PUT', 'DELETE']);
  if (!requireAdmin(req, res)) return;

  try {
    const slug = decodeURIComponent(slugFromRequest(req));
    if (req.method === 'DELETE') {
      deleteProduct(slug);
      return sendJson(res, 200, { ok: true });
    }
    const product = updateProduct(slug, await readJson(req));
    return sendJson(res, 200, { product });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
