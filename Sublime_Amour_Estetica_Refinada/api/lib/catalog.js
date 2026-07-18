'use strict';

const { getProduct: getStoredProduct, listProducts } = require('./product-store');

const SCHOOL_SET_SLUGS = Object.freeze(['lancheira', 'estojo']);
const SCHOOL_BAGS = Object.freeze(['mochila-grande', 'mochila-pequena']);

function getProduct(slug) {
  const product = getStoredProduct(String(slug || '').trim());
  if (!product) return null;
  return {
    name: product.name,
    category: product.category,
    price: product.price,
    size: product.size
  };
}

function hasSchoolBottleOffer(items) {
  const slugs = new Set(items.map(item => item.slug));
  return SCHOOL_BAGS.some(slug => slugs.has(slug)) && SCHOOL_SET_SLUGS.every(slug => slugs.has(slug));
}

module.exports = {
  get PRODUCTS() {
    return Object.freeze(Object.fromEntries(listProducts({ includeInactive: false }).map(product => [product.slug, product])));
  },
  getProduct,
  hasSchoolBottleOffer
};
