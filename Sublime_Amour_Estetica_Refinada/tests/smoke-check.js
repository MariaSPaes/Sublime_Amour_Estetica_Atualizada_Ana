const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const requiredFiles = [
  'index.html',
  'admin.html',
  'produto.html',
  'checkout.html',
  'termos.html',
  'privacidade.html',
  'assets/css/styles.css',
  'assets/css/admin.css',
  'assets/js/app.js',
  'assets/js/admin.js',
  'assets/js/products.js',
  'assets/js/config.js',
  'assets/js/checkout-api.js',
  'api/products.js',
  'api/lib/product-store.js',
  'api/lib/admin-auth.js',
  'api/lib/rate-limit.js',
  'api/admin/login.js',
  'api/admin/logout.js',
  'api/admin/images.js',
  'api/admin/products.js',
  'api/admin/products/[slug].js',
  'api/orders.js',
  'api/orders/[publicToken].js',
  'api/payments/mbway.js',
  'api/uploads/presign.js',
  'api/webhooks/payment-provider.js'
];

for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing ${file}`);
}

for (const file of ['assets/js/config.js', 'assets/js/products.js', 'assets/js/app.js', 'assets/js/admin.js', 'assets/js/checkout-api.js']) {
  new vm.Script(fs.readFileSync(path.join(root, file), 'utf8'), { filename: file });
}

for (const file of [
  'api/lib/catalog.js',
  'api/lib/product-store.js',
  'api/lib/admin-auth.js',
  'api/lib/rate-limit.js',
  'api/lib/http.js',
  'api/lib/portugal.js',
  'api/lib/store.js',
  'api/products.js',
  'api/admin/login.js',
  'api/admin/logout.js',
  'api/admin/images.js',
  'api/admin/products.js',
  'api/admin/products/[slug].js',
  'api/orders.js',
  'api/orders/[publicToken].js',
  'api/payments/mbway.js',
  'api/uploads/presign.js',
  'api/webhooks/payment-provider.js'
]) {
  require(path.join(root, file));
}

const htmlFiles = ['index.html', 'admin.html', 'produto.html', 'checkout.html', 'termos.html', 'privacidade.html'];
const missing = [];
const inlineHandlers = [];
const assetRe = /(?:src|href)="([^"#?]+)[^"]*"/g;
const inlineRe = /\s(?:style|onclick|onerror|onload)=/g;

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  if (inlineRe.test(html)) inlineHandlers.push(file);

  for (const match of html.matchAll(assetRe)) {
    const ref = match[1];
    if (/^(https?:|mailto:|tel:)/.test(ref) || ref.startsWith('#')) continue;
    if (!fs.existsSync(path.join(root, ref))) missing.push(`${file} -> ${ref}`);
  }
}

if (missing.length) throw new Error(`Missing linked assets:\n${missing.join('\n')}`);
if (inlineHandlers.length) throw new Error(`Inline style/event attributes found: ${inlineHandlers.join(', ')}`);

console.log('Smoke checks OK');
