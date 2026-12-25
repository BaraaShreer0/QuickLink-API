'use strict';

const { randomInt } = require('node:crypto');

const ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const CODE_LENGTH = 7;

function generateCode() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return code;
}

// Rejects impossible codes early, before they reach the database.
function isValidCode(code) {
  return /^[0-9A-Za-z]{7}$/.test(code);
}

module.exports = { generateCode, isValidCode };
