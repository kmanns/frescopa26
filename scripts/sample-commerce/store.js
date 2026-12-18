/**
 * Sample commerce store.
 *
 * Used when the site has no Adobe Commerce backend configured (no /config.json).
 * Products come from catalog.json in this folder; cart, wishlist, account and orders
 * are kept in the browser (localStorage + the auth cookies the header reads), and
 * changes are announced on the drop-in event bus with the same event names the
 * Commerce drop-ins use (cart/data, wishlist/data, authenticated), so the header
 * badges and account menu work the same way in both modes.
 */
import { events } from '@dropins/tools/event-bus.js';
import { localPath } from '../local-preview.js';

const CART_KEY = 'frescopa-sample-cart';
const WISHLIST_KEY = 'frescopa-sample-wishlist';
const PROFILE_KEY = 'frescopa-sample-profile';
const ORDERS_KEY = 'frescopa-sample-orders';
const FREE_SHIPPING_FROM = 35;
const SHIPPING_FEE = 5.95;
const TAX_RATE = 0.0725;

let catalogRequest;

/** True when commerce blocks should render from the sample catalog. */
export function isSampleCommerce() {
  return document.documentElement.dataset.commerce !== 'live';
}

/**
 * Loads the sample catalog (cached for the page).
 * @returns {Promise<{currency: string, categories: object[], products: object[]}>}
 */
export function getCatalog() {
  if (!catalogRequest) {
    const base = window.hlx?.codeBasePath || '';
    catalogRequest = fetch(`${base}/scripts/sample-commerce/catalog.json`)
      .then((resp) => {
        if (!resp.ok) throw new Error(`Sample catalog could not be loaded (HTTP ${resp.status})`);
        return resp.json();
      })
      .catch((error) => {
        catalogRequest = undefined;
        throw error;
      });
  }
  return catalogRequest;
}

/**
 * Finds a product by SKU or URL slug (case-insensitive).
 * @param {string} key SKU or slug
 */
export async function getProduct(key) {
  if (!key) return null;
  const { products } = await getCatalog();
  const k = key.trim().toLowerCase();
  return products.find((p) => p.sku.toLowerCase() === k || p.slug === k) || null;
}

/**
 * Lists products, optionally limited to categories and/or SKUs (in the order given).
 * @param {{categories?: string[], skus?: string[]}} [filter]
 */
export async function getProducts({ categories = [], skus = [] } = {}) {
  const { products } = await getCatalog();
  if (skus.length) {
    return skus.map((sku) => products.find((p) => p.sku.toLowerCase() === sku.toLowerCase()))
      .filter(Boolean);
  }
  if (!categories.length) return products;
  return products.filter((p) => categories.includes(p.category));
}

/** Simple ranked phrase search over name, category, description and attributes. */
export async function searchProducts(phrase) {
  const { products, categories } = await getCatalog();
  const terms = phrase.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const label = (id) => categories.find((c) => c.id === id)?.label || '';
  return products
    .map((p) => {
      const name = p.name.toLowerCase();
      const rest = [label(p.category), p.shortDescription, ...p.attributes.map((a) => a.value)]
        .join(' ').toLowerCase();
      let score = 0;
      const all = terms.every((t) => {
        if (name.includes(t)) { score += 3; return true; }
        if (rest.includes(t)) { score += 1; return true; }
        return false;
      });
      return all ? { p, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .map(({ p }) => p);
}

export async function getCategoryLabel(id) {
  const { categories } = await getCatalog();
  return categories.find((c) => c.id === id)?.label || '';
}

export function productUrl(product) {
  return localPath(`/products/${product.slug}`);
}

export function formatPrice(value, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(value);
}

function read(key, fallback) {
  try {
    const value = JSON.parse(window.localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

/* ---------- cart ---------- */

/**
 * The cart with product details and totals.
 * @returns {Promise<{items: object[], totalQuantity: number, subtotal: number,
 *   shipping: number, tax: number, total: number, freeShippingFrom: number}>}
 */
export async function getCart() {
  const lines = read(CART_KEY, []);
  const { products } = await getCatalog();
  const items = lines.map((line) => {
    const product = products.find((p) => p.sku === line.sku);
    if (!product) return null;
    return {
      ...product,
      quantity: line.quantity,
      rowTotal: Math.round(product.price * line.quantity * 100) / 100,
      url: productUrl(product),
    };
  }).filter(Boolean);
  const totalQuantity = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = Math.round(items.reduce((sum, i) => sum + i.rowTotal, 0) * 100) / 100;
  const shipping = !subtotal || subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  const tax = Math.round(subtotal * TAX_RATE * 100) / 100;
  return {
    items,
    totalQuantity,
    subtotal,
    shipping,
    tax,
    total: Math.round((subtotal + shipping + tax) * 100) / 100,
    freeShippingFrom: FREE_SHIPPING_FROM,
  };
}

async function publishCart() {
  const cart = await getCart();
  events.emit('cart/data', cart);
  return cart;
}

export async function addToCart(sku, quantity = 1) {
  const lines = read(CART_KEY, []);
  const line = lines.find((l) => l.sku === sku);
  if (line) line.quantity = Math.min(line.quantity + quantity, 99);
  else lines.push({ sku, quantity: Math.min(quantity, 99) });
  write(CART_KEY, lines);
  return publishCart();
}

export async function updateCartItem(sku, quantity) {
  const lines = read(CART_KEY, [])
    .map((l) => (l.sku === sku ? { ...l, quantity: Math.min(quantity, 99) } : l))
    .filter((l) => l.quantity > 0);
  write(CART_KEY, lines);
  return publishCart();
}

export function removeCartItem(sku) {
  return updateCartItem(sku, 0);
}

/* ---------- wishlist ---------- */

export function getWishlistSkus() {
  return read(WISHLIST_KEY, []);
}

export function isInWishlist(sku) {
  return getWishlistSkus().includes(sku);
}

function publishWishlist() {
  const skus = getWishlistSkus();
  events.emit('wishlist/data', { items: skus.map((sku) => ({ sku })), itemsCount: skus.length });
}

/**
 * Adds or removes a product from the wishlist.
 * @returns {boolean} true when the product is now in the wishlist
 */
export function toggleWishlist(sku) {
  const skus = getWishlistSkus();
  const inList = skus.includes(sku);
  write(WISHLIST_KEY, inList ? skus.filter((s) => s !== sku) : [...skus, sku]);
  publishWishlist();
  return !inList;
}

/* ---------- account ---------- */

function setCookie(name, value) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; SameSite=Lax`;
}

function hasCookie(name) {
  return document.cookie.split(';').some((c) => c.trim().startsWith(`${name}=`) && c.trim().length > name.length + 1);
}

export function isSignedIn() {
  return hasCookie('auth_dropin_user_token');
}

/** The signed-in demo shopper, or null. */
export function getProfile() {
  return isSignedIn() ? read(PROFILE_KEY, null) : null;
}

/**
 * Signs in a demo shopper. Any email and password work: nothing leaves the browser.
 * @param {{email: string, firstName?: string, lastName?: string}} profile
 */
export function signIn({ email, firstName, lastName }) {
  const saved = read(PROFILE_KEY, null);
  const sameShopper = saved && saved.email === email;
  const fallbackName = email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  const profile = {
    email,
    firstName: firstName || (sameShopper && saved.firstName) || fallbackName.split(' ')[0],
    lastName: lastName || (sameShopper && saved.lastName) || '',
    memberSince: (sameShopper && saved.memberSince) || new Date().toISOString(),
  };
  write(PROFILE_KEY, profile);
  setCookie('auth_dropin_user_token', `sample-${Date.now()}`);
  setCookie('auth_dropin_firstname', profile.firstName);
  if (profile.lastName) setCookie('auth_dropin_lastname', profile.lastName);
  events.emit('authenticated', true);
  return profile;
}

export function signOut() {
  ['auth_dropin_user_token', 'auth_dropin_firstname', 'auth_dropin_lastname'].forEach((name) => {
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/`;
  });
  events.emit('authenticated', false);
}

/* ---------- orders ---------- */

export function getOrders() {
  return read(ORDERS_KEY, []);
}

/**
 * Turns the cart into a demo order (no payment is taken) and empties the cart.
 * @returns {Promise<object|null>} the order, or null when the cart is empty
 */
export async function placeOrder() {
  const cart = await getCart();
  if (!cart.items.length) return null;
  const order = {
    number: `FR${String(Date.now()).slice(-8)}`,
    date: new Date().toISOString(),
    status: 'Processing',
    items: cart.items.map(({
      sku, name, image, price, quantity,
    }) => ({
      sku, name, image, price, quantity,
    })),
    subtotal: cart.subtotal,
    shipping: cart.shipping,
    tax: cart.tax,
    total: cart.total,
  };
  write(ORDERS_KEY, [order, ...getOrders()]);
  write(CART_KEY, []);
  await publishCart();
  return order;
}

/** Announces the stored cart, wishlist and sign-in state (once per page). */
let started = false;
export function startSampleCommerce() {
  if (started) return;
  started = true;
  publishCart().catch(() => {});
  publishWishlist();
  events.emit('authenticated', isSignedIn());
  // keep tabs in sync
  window.addEventListener('storage', (e) => {
    if (e.key === CART_KEY) publishCart().catch(() => {});
    if (e.key === WISHLIST_KEY) publishWishlist();
  });
}
