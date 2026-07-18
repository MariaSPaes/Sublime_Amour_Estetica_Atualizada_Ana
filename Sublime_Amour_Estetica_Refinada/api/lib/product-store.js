'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PRODUCTS_FILE = path.resolve(__dirname, '..', '..', 'assets', 'js', 'products.js');
const MAX_TEXT = 220;

function cleanText(value, max = MAX_TEXT) {
  return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

function readProducts() {
  const source = fs.readFileSync(PRODUCTS_FILE, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: PRODUCTS_FILE, timeout: 1000 });
  const products = sandbox.window.PRODUCTS;
  if (!Array.isArray(products)) throw new Error('Catalogo de produtos invalido.');
  return products.map(product => ({ ...product }));
}

function writeProducts(products) {
  const source = `'use strict';\nwindow.PRODUCTS = Object.freeze(${JSON.stringify(products, null, 2)});\n`;
  const tempFile = `${PRODUCTS_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tempFile, source, 'utf8');
  fs.renameSync(tempFile, PRODUCTS_FILE);
  return products;
}

function productMap() {
  return new Map(readProducts().map(product => [product.slug, product]));
}

function listProducts({ includeInactive = true } = {}) {
  const products = readProducts();
  return includeInactive ? products : products.filter(product => product.active !== false);
}

function getProduct(slug, { includeInactive = false } = {}) {
  const product = productMap().get(String(slug || '').trim());
  if (!product) return null;
  if (!includeInactive && product.active === false) return null;
  return product;
}

function normalizeArray(value, maxItems, maxLength) {
  const input = Array.isArray(value) ? value : String(value || '').split(/[,\n]/);
  return input.map(item => cleanText(item, maxLength)).filter(Boolean).slice(0, maxItems);
}

function normalizeImages(value) {
  const images = normalizeArray(value, 8, 160);
  for (const image of images) {
    if (!/^[\w .()@+-]+\.(webp|png|jpe?g)$/i.test(image) || image.includes('..')) {
      throw new Error(`Imagem invalida: ${image}`);
    }
  }
  return images;
}

function normalizeProduct(payload, existingSlug = '') {
  const slug = cleanText(payload.slug || existingSlug, 80).toLowerCase();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error('Slug invalido. Use letras, numeros e hifens.');

  const name = cleanText(payload.name, 120);
  const category = cleanText(payload.category, 80);
  const size = cleanText(payload.size, 120);
  const colors = normalizeArray(payload.colors, 12, 48);
  const images = normalizeImages(payload.images);
  const rawPrice = payload.price === '' || payload.price === null || typeof payload.price === 'undefined' ? null : Number(payload.price);
  const price = rawPrice === null ? null : Math.round(rawPrice * 100) / 100;

  if (name.length < 3) throw new Error('Indique o nome do produto.');
  if (category.length < 2) throw new Error('Indique a categoria.');
  if (size.length < 2) throw new Error('Indique o tamanho/descricao.');
  if (!colors.length) throw new Error('Indique pelo menos uma cor/opcao.');
  if (!images.length) throw new Error('Indique pelo menos uma imagem.');
  if (price !== null && (!Number.isFinite(price) || price < 0 || price > 10000)) throw new Error('Preco invalido.');

  return {
    slug,
    name,
    category,
    price,
    size,
    colors,
    images,
    direct: Boolean(payload.direct),
    active: payload.active !== false
  };
}

function createProduct(payload) {
  const products = readProducts();
  const product = normalizeProduct(payload);
  if (products.some(item => item.slug === product.slug)) throw new Error('Ja existe um produto com este slug.');
  products.push(product);
  writeProducts(products);
  return product;
}

function updateProduct(slug, payload) {
  const products = readProducts();
  const index = products.findIndex(item => item.slug === String(slug || '').trim());
  if (index === -1) throw new Error('Produto nao encontrado.');
  const product = normalizeProduct({ ...payload, slug: products[index].slug }, products[index].slug);
  products[index] = product;
  writeProducts(products);
  return product;
}

function deleteProduct(slug) {
  const products = readProducts();
  const next = products.filter(item => item.slug !== String(slug || '').trim());
  if (next.length === products.length) throw new Error('Produto nao encontrado.');
  writeProducts(next);
  return true;
}

module.exports = {
  createProduct,
  deleteProduct,
  getProduct,
  listProducts,
  normalizeProduct,
  updateProduct
};
