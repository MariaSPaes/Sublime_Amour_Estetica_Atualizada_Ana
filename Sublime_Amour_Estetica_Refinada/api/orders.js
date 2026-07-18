'use strict';

const { getProduct, hasSchoolBottleOffer } = require('./lib/catalog');
const { methodNotAllowed, readJson, sendJson } = require('./lib/http');
const { rateLimit } = require('./lib/rate-limit');
const {
  cleanText,
  estimateShipping,
  isPortugueseMobile,
  isValidDistrict,
  normalizePhone,
  normalizePostalCode,
  postalArea,
  validateNif
} = require('./lib/portugal');
const { findByIdempotency, makePublicToken, orderNumber, saveOrder } = require('./lib/store');

const EURO = 'EUR';
const PAYMENT_METHODS = new Set(['MBWAY', 'BANK_TRANSFER']);

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function normalizeItem(raw) {
  const product = getProduct(raw?.slug);
  if (!product) throw new Error('Produto invalido no carrinho.');

  const qty = Math.max(1, Math.min(20, Number(raw.qty) || 1));
  const unitPrice = product.price;
  const lineKnown = typeof unitPrice === 'number';

  return {
    slug: cleanText(raw.slug, 80),
    name: product.name,
    category: product.category,
    size: product.size,
    qty,
    unitPrice,
    lineTotal: lineKnown ? roundMoney(unitPrice * qty) : null,
    priceStatus: lineKnown ? 'known' : 'manual_quote',
    color: cleanText(raw.color, 80),
    childName: cleanText(raw.childName, 80),
    theme: cleanText(raw.theme, 120),
    notes: cleanText(raw.notes, 300),
    artFileName: cleanText(raw.artFileName, 160)
  };
}

function buildWhatsappUrl(order) {
  const lines = order.items.map(item => {
    const price = item.lineTotal === null ? 'sob consulta' : `${item.lineTotal.toFixed(2).replace('.', ',')} EUR`;
    return `- ${item.name} | ${item.color || 'cor a confirmar'} | qtd ${item.qty} | nome ${item.childName || '-'} | tema ${item.theme || '-'} | ${price}`;
  });
  const total = order.totals.totalKnown
    ? `${order.totals.estimatedTotal.toFixed(2).replace('.', ',')} EUR`
    : 'a confirmar';
  const message = [
    `Ola! Quero confirmar a encomenda ${order.orderId}.`,
    '',
    ...lines,
    '',
    `Entrega: ${order.fulfillment.shipping.label}`,
    `Total: ${total}`,
    '',
    `Nome: ${order.customer.name}`,
    `Telemovel: ${order.customer.phoneDisplay}`,
    `Morada: ${order.customer.address}, ${order.customer.postalCode} ${order.customer.locality}`,
    `Distrito: ${order.customer.district}`,
    '',
    'Envio as imagens/referencias nesta conversa.'
  ].join('\n');
  return `https://wa.me/351939853121?text=${encodeURIComponent(message)}`;
}

function validateOrder(payload) {
  const customer = payload.customer || {};
  const name = cleanText(customer.name, 120);
  const email = cleanText(customer.email, 160).toLowerCase();
  const phone = normalizePhone(customer.phone);
  const address = cleanText(customer.address, 400);
  const postalCode = normalizePostalCode(customer.postalCode);
  const locality = cleanText(customer.locality, 120);
  const district = cleanText(customer.district, 80);
  const billingNif = validateNif(customer.billingNif);
  const paymentMethod = cleanText(payload.paymentMethod || 'MBWAY', 24).toUpperCase();
  const items = Array.isArray(payload.items) ? payload.items.map(normalizeItem) : [];

  if (name.length < 3) throw new Error('Indique o nome completo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Indique um email valido.');
  if (!isPortugueseMobile(phone)) throw new Error('Indique um telemovel portugues valido.');
  if (!postalCode) throw new Error('Indique um codigo postal portugues no formato 0000-000.');
  if (locality.length < 2) throw new Error('Indique a localidade.');
  if (!isValidDistrict(district)) throw new Error('Selecione um distrito valido de Portugal.');
  if (address.length < 8) throw new Error('Indique a morada completa.');
  if (billingNif === null) throw new Error('O NIF indicado nao e valido.');
  if (!PAYMENT_METHODS.has(paymentMethod)) throw new Error('Metodo de pagamento invalido.');
  if (!items.length) throw new Error('O carrinho esta vazio.');
  if (items.length > 30) throw new Error('A encomenda tem demasiadas linhas.');
  if (!payload.consents?.privacy || !payload.consents?.customization) throw new Error('Confirme os consentimentos obrigatorios.');

  const area = postalArea(postalCode);
  const knownSubtotal = roundMoney(items.reduce((sum, item) => sum + (item.lineTotal || 0), 0));
  const manualQuote = items.some(item => item.lineTotal === null);
  const shipping = estimateShipping(payload.shipping?.method, postalCode, knownSubtotal);
  const shippingAmount = typeof shipping.amount === 'number' ? shipping.amount : 0;
  const totalKnown = !manualQuote && typeof shipping.amount === 'number';
  const estimatedTotal = roundMoney(knownSubtotal + shippingAmount);
  const campaigns = hasSchoolBottleOffer(items) ? [{
    code: 'SCHOOL_BOTTLE_2026',
    label: 'Garrafa personalizada de oferta no conjunto mochila + lancheira + estojo',
    status: 'eligible'
  }] : [];

  return {
    orderId: orderNumber(),
    publicToken: makePublicToken(),
    clientRequestId: cleanText(payload.clientRequestId, 120),
    status: 'AWAITING_CONFIRMATION',
    createdAt: new Date().toISOString(),
    currency: EURO,
    customer: {
      name,
      email,
      phone,
      phoneDisplay: `+351 ${phone.slice(0, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}`,
      address,
      postalCode,
      locality,
      district,
      country: 'PT',
      billingNif: billingNif || ''
    },
    items,
    notes: cleanText(payload.notes, 500),
    totals: {
      knownSubtotal,
      shippingAmount: typeof shipping.amount === 'number' ? shipping.amount : null,
      estimatedTotal: totalKnown ? estimatedTotal : knownSubtotal,
      totalKnown,
      manualQuote
    },
    payment: {
      method: paymentMethod,
      status: 'PENDING_CONFIRMATION',
      provider: paymentMethod === 'MBWAY' ? 'MB WAY' : 'Transferencia bancaria'
    },
    fulfillment: {
      shipping,
      area
    },
    campaigns
  };
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  const limit = rateLimit(req, { keyPrefix: 'orders', max: 20 });
  if (!limit.ok) {
    res.setHeader('Retry-After', String(limit.retryAfter));
    return sendJson(res, 429, { error: 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.' });
  }

  try {
    const payload = await readJson(req);
    const existing = findByIdempotency(payload.clientRequestId);
    if (existing) {
      return sendJson(res, 200, {
        orderId: existing.orderId,
        publicToken: existing.publicToken,
        status: existing.status,
        totals: existing.totals,
        contact: { whatsappUrl: buildWhatsappUrl(existing) }
      });
    }

    const order = saveOrder(validateOrder(payload));
    return sendJson(res, 201, {
      orderId: order.orderId,
      publicToken: order.publicToken,
      status: order.status,
      totals: order.totals,
      payment: order.payment,
      fulfillment: order.fulfillment,
      campaigns: order.campaigns,
      contact: { whatsappUrl: buildWhatsappUrl(order) },
      nextActions: [
        'Confirmar artes e imagens por WhatsApp',
        'Confirmar prazo de producao',
        'Confirmar pagamento antes da producao'
      ]
    });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Pedido invalido.' });
  }
};
