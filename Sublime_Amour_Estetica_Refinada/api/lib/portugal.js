'use strict';

const DISTRICTS = Object.freeze([
  'Aveiro', 'Beja', 'Braga', 'Braganca', 'Castelo Branco', 'Coimbra', 'Evora',
  'Faro', 'Guarda', 'Leiria', 'Lisboa', 'Portalegre', 'Porto', 'Santarem',
  'Setubal', 'Viana do Castelo', 'Vila Real', 'Viseu', 'Acores', 'Madeira'
]);

function cleanText(value, max = 240) {
  return String(value ?? '')
    .replace(/[<>"'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

function normalizePortuguese(value) {
  return cleanText(value, 80)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizePhone(value) {
  let digits = String(value ?? '').replace(/\D/g, '');
  if (digits.startsWith('00351')) digits = digits.slice(5);
  if (digits.startsWith('351')) digits = digits.slice(3);
  return digits;
}

function isPortugueseMobile(value) {
  return /^9\d{8}$/.test(normalizePhone(value));
}

function normalizePostalCode(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (digits.length !== 7) return '';
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}

function postalArea(postalCode) {
  const normalized = normalizePostalCode(postalCode);
  if (!normalized) return null;
  const prefix = Number(normalized.slice(0, 4));
  const region = prefix >= 9000 ? 'islands' : 'mainland';
  let district = 'Portugal';

  if (prefix >= 1000 && prefix <= 1999) district = 'Lisboa';
  else if (prefix >= 2000 && prefix <= 2399) district = 'Santarem';
  else if (prefix >= 2400 && prefix <= 2599) district = 'Leiria';
  else if (prefix >= 2600 && prefix <= 2799) district = 'Lisboa';
  else if (prefix >= 2800 && prefix <= 2999) district = 'Setubal';
  else if (prefix >= 3000 && prefix <= 3499) district = 'Coimbra';
  else if (prefix >= 3500 && prefix <= 3699) district = 'Viseu';
  else if (prefix >= 3700 && prefix <= 3899) district = 'Aveiro';
  else if (prefix >= 4000 && prefix <= 4499) district = 'Porto';
  else if (prefix >= 4500 && prefix <= 4699) district = 'Aveiro';
  else if (prefix >= 4700 && prefix <= 4899) district = 'Braga';
  else if (prefix >= 4900 && prefix <= 4999) district = 'Viana do Castelo';
  else if (prefix >= 5000 && prefix <= 5499) district = 'Vila Real';
  else if (prefix >= 6000 && prefix <= 6299) district = 'Castelo Branco';
  else if (prefix >= 6300 && prefix <= 6499) district = 'Guarda';
  else if (prefix >= 7000 && prefix <= 7499) district = 'Evora';
  else if (prefix >= 7500 && prefix <= 7999) district = 'Beja';
  else if (prefix >= 8000 && prefix <= 8999) district = 'Faro';
  else if (prefix >= 9000 && prefix <= 9499) district = 'Madeira';
  else if (prefix >= 9500 && prefix <= 9999) district = 'Acores';

  return { postalCode: normalized, prefix, district, region };
}

function estimateShipping(method, postalCode, knownSubtotal) {
  const selected = cleanText(method || 'ctt', 24).toLowerCase();
  if (selected === 'pickup') {
    return {
      method: 'pickup',
      label: 'Levantamento em Alfornelos, Amadora',
      amount: 0,
      status: 'confirmed'
    };
  }

  const area = postalArea(postalCode);
  if (!area) {
    return { method: 'ctt', label: 'Envio CTT', amount: null, status: 'manual_postal_check' };
  }
  if (area.region === 'islands') {
    return {
      method: 'ctt',
      label: `Envio CTT - ${area.district}`,
      amount: null,
      status: 'manual_islands_quote'
    };
  }

  return {
    method: 'ctt',
    label: 'Envio CTT - Portugal continental',
    amount: knownSubtotal >= 75 ? 0 : 4.5,
    status: knownSubtotal >= 75 ? 'free_shipping' : 'estimated'
  };
}

function isValidDistrict(value) {
  const normalized = normalizePortuguese(value);
  return DISTRICTS.includes(normalized);
}

function validateNif(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (!/^\d{9}$/.test(digits)) return null;

  const check = digits
    .slice(0, 8)
    .split('')
    .reduce((sum, digit, index) => sum + Number(digit) * (9 - index), 0);
  const control = 11 - (check % 11);
  const expected = control >= 10 ? 0 : control;
  return expected === Number(digits[8]) ? digits : null;
}

module.exports = {
  cleanText,
  estimateShipping,
  isPortugueseMobile,
  isValidDistrict,
  normalizePhone,
  normalizePostalCode,
  postalArea,
  validateNif
};
