// Shared helpers: API calls, icons, sidebar, messages
const ICONS = {
  home: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8"/>',
  cart: '<circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M2 3h3l3 13h11l2-9H6"/>',
  bag: '<path d="M5 8h14l1 13H4zM9 8V6a3 3 0 016 0v2"/>',
  wallet: '<path d="M3 6h16v14H3zM3 6l13-3v3M15 12h6v4h-6z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0114 0M16 4a4 4 0 010 8M18 15a6 6 0 014 6"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
  out: '<path d="M10 4H4v16h6M16 8l4 4-4 4M20 12H9"/>',
  edit: '<path d="M4 20l4-1L20 7l-3-3L5 16z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  warn: '<path d="M12 3l10 18H2zM12 10v5M12 18v.1"/>',
  print: '<path d="M7 9V3h10v6M7 17H3V9h18v8h-4M7 14h10v7H7z"/>',
  chat: '<path d="M21 12a9 9 0 01-13 8l-5 1 1-5a9 9 0 1117-4z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
const LOGO = '<svg class="logo" viewBox="0 0 64 56" aria-hidden="true" fill="none" stroke="#fcc419" stroke-width="5" stroke-linejoin="round"><path d="M4 28L32 5l28 23M12 26v26h40V26"/><path d="M23 46l15-15M32 25l12 12"/></svg>';

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const tsh = (n) => 'TSh ' + fmt(n);
const date = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '');
const emptyRow = (cols, msg) => `<tr><td colspan="${cols}" class="empty">${msg}</td></tr>`;

function ensureFooter(shopName = 'Kishola Hardware') {
  document.body.classList.toggle('login-body', Boolean($('.login-page')));
  let footer = $('#site-footer');
  if (!footer) {
    footer = document.createElement('footer');
    footer.id = 'site-footer';
    footer.className = 'site-footer';
    footer.innerHTML = `<div><span class="footer-shop"></span></div><div>&copy; <span class="footer-year"></span> All rights reserved.</div>`;
    document.body.append(footer);
  }
  $('.footer-shop', footer).textContent = shopName;
  $('.footer-year', footer).textContent = new Date().getFullYear();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => ensureFooter());
} else {
  ensureFooter();
}

async function api(url, method = 'GET', body) {
  const res = await fetch('/api' + url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith('/auth/login')) {
    location.href = '/index.html';
    return new Promise(() => {});
  }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function toast(message, isError) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.setAttribute('role', 'status');
  el.textContent = message;
  (document.querySelector('dialog[open]') || document.body).append(el);
  setTimeout(() => el.remove(), 4000);
}
window.addEventListener('unhandledrejection', (e) => toast(e.reason.message, true));

// Runs a form submit once and shows any error
function onSubmit(form, handler) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.submitter;
    if (button) button.disabled = true;
    try { await handler(Object.fromEntries(new FormData(form)), e); }
    catch (err) { toast(err.message, true); }
    finally { if (button) button.disabled = false; }
  });
}

// Builds the sidebar and returns { user, shop }
async function layout(page, roles = ['superadmin', 'admin', 'cashier']) {
  const me = await api('/auth/me');
  ensureFooter(me.shop.shop_name);
  if (!roles.includes(me.user.role)) {
    location.href = '/dashboard.html';
    return new Promise(() => {});
  }
  const all = ['superadmin', 'admin', 'cashier'];
  const boss = ['superadmin', 'admin'];
  const menu = [
    ['dashboard', 'Dashboard', 'home', all], ['products', 'Products', 'box', all], ['sales', 'Sales', 'cart', all],
    ['purchases', 'Purchases', 'bag', boss], ['expenses', 'Expenses', 'wallet', boss], ['reports', 'Reports', 'chart', boss],
    ['users', 'Users', 'users', boss], ['settings', 'Settings', 'gear', all]
  ];
  const nav = document.createElement('nav');
  nav.className = 'sidebar';
  nav.innerHTML = `<div class="brand">${LOGO}<div>${esc(me.shop.shop_name.toUpperCase())}</div></div>` +
    menu.filter((m) => m[3].includes(me.user.role))
      .map(([id, label, ic]) => `<a href="/${id}.html" class="${id === page ? 'active' : ''}">${icon(ic)}${label}</a>`).join('') +
    `<button type="button" id="logout">${icon('out')}Logout</button>`;
  document.body.prepend(nav);
  $('#logout').onclick = async () => { await api('/auth/logout', 'POST'); location.href = '/index.html'; };
  const who = $('#who');
  if (who) who.textContent = `${me.user.name} (${me.user.role})`;
  return me;
}

