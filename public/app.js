'use strict';

const form = document.getElementById('link-form');
const input = document.getElementById('url');
const submitButton = form.querySelector('button');
const refreshButton = document.getElementById('refresh');
const message = document.getElementById('message');
const empty = document.getElementById('empty');
const table = document.getElementById('links-table');
const tableBody = document.getElementById('links-body');

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle('error', isError);
}

async function requestJson(path, options) {
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error('Cannot reach the server. Check that it is running.');
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Something went wrong. Try again.');
  }
  return data;
}

function createCell(content, className) {
  const cell = document.createElement('td');
  cell.append(content);
  if (className) {
    cell.className = className;
  }
  return cell;
}

async function copyLink(button, shortUrl) {
  try {
    // Browsers offer the clipboard only on localhost and HTTPS pages.
    await navigator.clipboard.writeText(shortUrl);
  } catch {
    showMessage('Could not copy the link. Select it and copy it manually.', true);
    return;
  }
  showMessage(`Copied ${shortUrl}`);
  button.textContent = 'Copied';
  setTimeout(() => {
    button.textContent = 'Copy';
  }, 2000);
}

function createCopyButton(shortUrl) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'secondary copy';
  button.textContent = 'Copy';
  button.setAttribute('aria-label', `Copy ${shortUrl}`);
  button.addEventListener('click', () => copyLink(button, shortUrl));
  return button;
}

// User data is added as text nodes and never through innerHTML, so a URL that
// contains HTML is displayed as plain text instead of being executed (XSS).
function createRow(link) {
  const anchor = document.createElement('a');
  anchor.href = link.shortUrl;
  anchor.textContent = link.shortUrl;
  anchor.target = '_blank';
  anchor.rel = 'noopener noreferrer';

  const shortLink = document.createElement('div');
  shortLink.className = 'short-link';
  shortLink.append(anchor, createCopyButton(link.shortUrl));

  const row = document.createElement('tr');
  row.append(
    createCell(shortLink),
    createCell(link.originalUrl, 'original'),
    createCell(String(link.visits), 'number')
  );
  return row;
}

async function loadLinks() {
  try {
    const links = await requestJson('/api/links');
    tableBody.replaceChildren(...links.map(createRow));
    table.hidden = links.length === 0;
    empty.hidden = links.length > 0;
    empty.textContent = 'No links yet. Shorten your first one above.';
  } catch (err) {
    table.hidden = true;
    empty.hidden = false;
    empty.textContent = `Could not load the links. ${err.message}`;
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  submitButton.disabled = true;
  try {
    const link = await requestJson('/api/links', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: input.value }),
    });
    form.reset();
    showMessage(`Short link created: ${link.shortUrl}`);
    await loadLinks();
  } catch (err) {
    showMessage(err.message, true);
  } finally {
    submitButton.disabled = false;
  }
});

refreshButton.addEventListener('click', loadLinks);

// Short links open in a new tab, so update the counters on return.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    loadLinks();
  }
});

loadLinks();
