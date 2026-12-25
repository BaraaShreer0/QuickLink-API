'use strict';

const MAX_URL_LENGTH = 2048;

// Returns the normalized URL, or null when the input is not a valid
// http/https address.
function normalizeUrl(input) {
  if (typeof input !== 'string') {
    return null;
  }

  const trimmed = input.trim();
  if (trimmed.length > MAX_URL_LENGTH || !/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  try {
    return new URL(trimmed).href;
  } catch {
    return null;
  }
}

module.exports = { normalizeUrl };
