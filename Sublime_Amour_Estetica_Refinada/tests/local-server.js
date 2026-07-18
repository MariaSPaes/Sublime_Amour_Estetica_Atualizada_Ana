const fs = require('fs');
const http = require('http');
const path = require('path');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 8080);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp'
};

http.createServer((request, response) => {
  let requestPath = decodeURIComponent(request.url.split('?')[0]);
  if (requestPath === '/api/products' || requestPath === '/api/products/') {
    require('../api/products')(request, response);
    return;
  }
  if (requestPath === '/api/admin/login' || requestPath === '/api/admin/login/') {
    require('../api/admin/login')(request, response);
    return;
  }
  if (requestPath === '/api/admin/logout' || requestPath === '/api/admin/logout/') {
    require('../api/admin/logout')(request, response);
    return;
  }
  if (requestPath === '/api/admin/images' || requestPath === '/api/admin/images/') {
    require('../api/admin/images')(request, response);
    return;
  }
  if (requestPath === '/api/admin/products' || requestPath === '/api/admin/products/') {
    require('../api/admin/products')(request, response);
    return;
  }
  if (requestPath.startsWith('/api/admin/products/')) {
    request.query = { slug: requestPath.split('/').pop() };
    require('../api/admin/products/[slug]')(request, response);
    return;
  }
  if (requestPath === '/api/orders' || requestPath === '/api/orders/') {
    require('../api/orders')(request, response);
    return;
  }
  if (requestPath.startsWith('/api/orders/')) {
    request.query = { publicToken: requestPath.split('/').pop() };
    require('../api/orders/[publicToken]')(request, response);
    return;
  }
  if (requestPath === '/api/payments/mbway' || requestPath === '/api/payments/mbway/') {
    require('../api/payments/mbway')(request, response);
    return;
  }
  if (requestPath === '/api/uploads/presign' || requestPath === '/api/uploads/presign/') {
    require('../api/uploads/presign')(request, response);
    return;
  }
  if (requestPath === '/api/webhooks/payment-provider' || requestPath === '/api/webhooks/payment-provider/') {
    require('../api/webhooks/payment-provider')(request, response);
    return;
  }
  if (requestPath === '/') requestPath = '/index.html';
  const file = path.normalize(path.join(root, requestPath));

  if (!file.startsWith(root)) {
    response.writeHead(403);
    response.end('Forbidden');
    return;
  }

  fs.readFile(file, (error, data) => {
    if (error) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Not found');
      return;
    }
    response.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    response.end(data);
  });
}).listen(port, '127.0.0.1', () => {
  console.log(`Local preview running at http://127.0.0.1:${port}`);
});
