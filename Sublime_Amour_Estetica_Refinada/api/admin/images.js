'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { requireAdmin } = require('../lib/admin-auth');
const { methodNotAllowed, sendJson } = require('../lib/http');

const PRODUCTS_DIR = path.resolve(__dirname, '..', '..', 'assets', 'images', 'products');
const MAX_TOTAL = 18 * 1024 * 1024;
const MAX_FILE = 6 * 1024 * 1024;
const ALLOWED = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
]);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

function readBuffer(req, limit = MAX_TOTAL) {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('Imagens demasiado grandes.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function parseHeaders(raw) {
  return Object.fromEntries(String(raw).split('\r\n').map(line => {
    const index = line.indexOf(':');
    if (index === -1) return null;
    return [line.slice(0, index).trim().toLowerCase(), line.slice(index + 1).trim()];
  }).filter(Boolean));
}

function parseMultipart(buffer, boundary) {
  if (boundary.length > 100) throw new Error('Envio de imagem invalido.');
  const boundaryText = `--${boundary}`;
  return buffer.toString('binary').split(boundaryText).slice(1, -1).map(part => {
    const clean = part.replace(/^\r\n/, '').replace(/\r\n$/, '');
    const separator = clean.indexOf('\r\n\r\n');
    if (separator === -1) return null;
    const headers = parseHeaders(clean.slice(0, separator));
    const content = Buffer.from(clean.slice(separator + 4), 'binary');
    const disposition = headers['content-disposition'] || '';
    const filenameMatch = disposition.match(/filename="([^"]+)"/i);
    return filenameMatch ? {
      filename: filenameMatch[1],
      type: headers['content-type'] || '',
      content
    } : null;
  }).filter(Boolean);
}

function safeBaseName(filename) {
  const base = path.basename(filename, path.extname(filename))
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base || 'produto';
}

function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) return 'image/png';
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) return 'image/webp';
  return '';
}

function isInsideProductsDir(target) {
  const relative = path.relative(PRODUCTS_DIR, target);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function saveImage(file) {
  const detectedType = detectImageType(file.content);
  const expectedExt = ALLOWED.get(detectedType);
  const originalExt = path.extname(file.filename).toLowerCase();
  if (!expectedExt || !ALLOWED_EXTENSIONS.has(originalExt) || (file.type && file.type !== detectedType)) {
    throw new Error('Use apenas imagens JPG, PNG ou WebP.');
  }
  if (!file.content.length || file.content.length > MAX_FILE) {
    throw new Error('Cada imagem deve ter ate 6 MB.');
  }

  fs.mkdirSync(PRODUCTS_DIR, { recursive: true });
  const ext = expectedExt === '.jpg' && originalExt === '.jpeg' ? '.jpeg' : expectedExt;
  const filename = `${safeBaseName(file.filename)}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  const target = path.join(PRODUCTS_DIR, filename);
  if (!isInsideProductsDir(target)) throw new Error('Nome de imagem invalido.');
  fs.writeFileSync(target, file.content);
  return filename;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res, ['POST']);
  if (!requireAdmin(req, res)) return;

  try {
    const contentType = req.headers['content-type'] || '';
    const boundaryMatch = contentType.match(/boundary=(?:"([^"]+)"|([^;]+))/i);
    const boundary = boundaryMatch?.[1] || boundaryMatch?.[2];
    if (!boundary) throw new Error('Envio de imagem invalido.');
    const files = parseMultipart(await readBuffer(req), boundary).slice(0, 8);
    if (!files.length) throw new Error('Escolha pelo menos uma imagem.');
    const images = files.map(saveImage);
    return sendJson(res, 201, { images });
  } catch (error) {
    return sendJson(res, 400, { error: error.message || 'Nao foi possivel guardar a imagem.' });
  }
};
