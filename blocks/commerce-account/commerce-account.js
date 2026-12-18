import { localPath, sitePathname } from '../../scripts/local-preview.js';
import { CUSTOMER_LOGIN_PATH, checkIsAuthenticated } from '../../scripts/commerce.js';
import {
  formatPrice,
  getOrders,
  getProducts,
  getProfile,
  getWishlistSkus,
  isSampleCommerce,
  signOut,
} from '../../scripts/sample-commerce/store.js';
import { createProductImage, loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function card(title, className) {
  const section = el('section', `account-card ${className}`);
  section.append(el('h2', 'account-card-title', title));
  return section;
}

function linkButton(label, href, variant = '') {
  const a = el('a', `button ${variant}`.trim(), label);
  a.href = localPath(href);
  return a;
}

const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });

/**
 * Account dashboard: greeting, profile, recent orders and saved items.
 * Sends signed-out shoppers to the sign-in page. In sample mode, everything
 * comes from this browser (demo shopper, sample orders, wishlist).
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  if (!checkIsAuthenticated()) {
    window.location.href = localPath(`${CUSTOMER_LOGIN_PATH}?returnUrl=${encodeURIComponent(sitePathname())}`);
    return;
  }
  block.textContent = '';

  if (!isSampleCommerce()) {
    // Live stores: link to the account areas served by the Commerce drop-ins.
    const nav = card('Your account', 'account-links');
    [['Orders', '/customer/orders'], ['Addresses', '/customer/address'], ['Wishlist', '/wishlist']]
      .forEach(([label, href]) => nav.append(linkButton(label, href, 'secondary')));
    block.append(nav);
    return;
  }

  await loadSampleCommerceCSS();
  const profile = getProfile() || { firstName: 'there', email: '' };
  const orders = getOrders();
  const saved = await getProducts({ skus: getWishlistSkus() });

  const hero = el('div', 'account-hero');
  hero.append(el('p', 'account-eyebrow', 'Your account'));
  hero.append(el('h1', 'account-title', `Hi ${profile.firstName}, welcome back.`));
  hero.append(el('p', 'account-lede', 'Track your orders, revisit saved favourites and keep your details up to date.'));
  block.append(hero);

  const grid = el('div', 'account-grid');

  // orders
  const ordersCard = card('Recent orders', 'account-orders');
  if (!orders.length) {
    ordersCard.append(el('p', '', 'No orders yet. Your next favourite roast is a click away.'));
    ordersCard.append(linkButton('Shop coffee', '/coffee'));
  } else {
    const list = el('ul', 'account-order-list');
    orders.slice(0, 5).forEach((order) => {
      const li = el('li', 'account-order');
      const head = el('div', 'account-order-head');
      head.append(
        el('strong', '', `Order ${order.number}`),
        el('span', 'account-order-status', order.status),
      );
      const meta = el('p', 'account-order-meta', `${dateFormat.format(new Date(order.date))} · ${order.items.reduce((n, i) => n + i.quantity, 0)} items · ${formatPrice(order.total)}`);
      const thumbs = el('div', 'account-order-thumbs');
      order.items.slice(0, 4)
        .forEach((item) => thumbs.append(createProductImage(item, { width: 64 })));
      li.append(head, meta, thumbs);
      list.append(li);
    });
    ordersCard.append(list);
  }
  grid.append(ordersCard);

  // profile
  const profileCard = card('Account details', 'account-profile');
  const dl = el('dl', 'account-details');
  [['Name', [profile.firstName, profile.lastName].filter(Boolean).join(' ')], ['Email', profile.email],
    ['Member since', profile.memberSince ? dateFormat.format(new Date(profile.memberSince)) : '']]
    .filter(([, v]) => v)
    .forEach(([k, v]) => {
      const row = el('div');
      row.append(el('dt', '', k), el('dd', '', v));
      dl.append(row);
    });
  profileCard.append(dl);
  const out = el('button', 'button secondary', 'Sign out');
  out.type = 'button';
  out.addEventListener('click', () => {
    signOut();
    window.location.href = localPath('/');
  });
  profileCard.append(out);
  grid.append(profileCard);

  // wishlist
  const wishCard = card('Saved for later', 'account-wishlist');
  if (!saved.length) {
    wishCard.append(el('p', '', 'Tap the heart on any product to save it here.'));
  } else {
    const list = el('ul', 'account-saved');
    saved.slice(0, 4).forEach((p) => {
      const li = el('li');
      const a = el('a');
      a.href = localPath(`/products/${p.slug}`);
      a.append(createProductImage(p, { width: 120 }), el('span', '', p.name));
      li.append(a);
      list.append(li);
    });
    wishCard.append(list);
  }
  wishCard.append(linkButton('View wishlist', '/wishlist', 'secondary'));
  grid.append(wishCard);

  block.append(grid);
  block.append(el('p', 'sample-note', 'Demo store: your account, orders and wishlist are saved in this browser only.'));
}
