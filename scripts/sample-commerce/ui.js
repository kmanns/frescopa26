/**
 * Shared UI for sample-catalog rendering: product cards, wishlist toggles,
 * add-to-cart buttons and the "added to cart" toast. Styles: sample-commerce.css.
 */
import { loadCSS } from '../aem.js';
import { localPath } from '../local-preview.js';
import {
  addToCart,
  formatPrice,
  isInWishlist,
  productUrl,
  toggleWishlist,
} from './store.js';

export const HEART_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" stroke-linejoin="round"></path></svg>';
const BAG_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 8h12l-1 11H7L6 8Z"></path><path d="M9 8a3 3 0 0 1 6 0" stroke-linecap="round"></path></svg>';

let cssLoaded;
export function loadSampleCommerceCSS() {
  if (!cssLoaded) {
    const base = window.hlx?.codeBasePath || '';
    cssLoaded = loadCSS(`${base}/scripts/sample-commerce/sample-commerce.css`);
  }
  return cssLoaded;
}

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

/** Shows a short confirmation at the bottom of the screen. */
export function showToast(message, action) {
  loadSampleCommerceCSS();
  let region = document.querySelector('.sample-toast-region');
  if (!region) {
    region = el('div', 'sample-toast-region');
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.append(region);
  }
  const toast = el('div', 'sample-toast');
  const text = el('span');
  text.textContent = message;
  toast.append(text);
  if (action) {
    const link = el('a');
    link.href = localPath(action.href);
    link.textContent = action.label;
    toast.append(link);
  }
  region.replaceChildren(toast);
  requestAnimationFrame(() => toast.classList.add('is-visible'));
  setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(() => toast.remove(), 400);
  }, 3600);
}

/**
 * A heart button that adds/removes a product from the wishlist.
 * @param {object} product
 * @param {{onChange?: Function, withLabel?: boolean}} [opts]
 */
export function createWishlistToggle(product, { onChange, withLabel = false } = {}) {
  const button = el('button', 'sample-wishlist-toggle', HEART_ICON);
  button.type = 'button';
  const label = el('span', 'sample-wishlist-toggle-label');
  if (withLabel) button.append(label);
  const update = () => {
    const active = isInWishlist(product.sku);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active
      ? `Remove ${product.name} from wishlist`
      : `Add ${product.name} to wishlist`);
    label.textContent = active ? 'Saved' : 'Save';
  };
  update();
  button.addEventListener('click', (e) => {
    e.preventDefault();
    const added = toggleWishlist(product.sku);
    update();
    showToast(added ? `${product.name} saved to your wishlist.` : `${product.name} removed from your wishlist.`, added ? { label: 'View wishlist', href: '/wishlist' } : null);
    onChange?.(added);
  });
  return button;
}

/**
 * An add-to-cart button.
 * @param {object} product
 * @param {{getQuantity?: Function, label?: string, className?: string}} [opts]
 */
export function createAddToCart(product, { getQuantity = () => 1, label = 'Add to cart', className = '' } = {}) {
  const button = el('button', `button sample-add-to-cart ${className}`.trim());
  button.type = 'button';
  button.innerHTML = `${BAG_ICON}<span></span>`;
  button.querySelector('span').textContent = label;
  if (!product.inStock) {
    button.disabled = true;
    button.querySelector('span').textContent = 'Out of stock';
    return button;
  }
  button.addEventListener('click', async (e) => {
    e.preventDefault();
    button.disabled = true;
    const quantity = getQuantity();
    await addToCart(product.sku, quantity);
    button.disabled = false;
    showToast(`${quantity > 1 ? `${quantity} × ` : ''}${product.name} added to your cart.`, { label: 'View cart', href: '/cart' });
  });
  button.setAttribute('aria-label', `${label}: ${product.name}`);
  return button;
}

/** A − / + quantity control. Returns { element, getValue, setValue }. */
export function createQuantityStepper(value = 1, {
  min = 1, max = 99, label = 'Quantity', onChange,
} = {}) {
  const wrap = el('div', 'sample-qty');
  const minus = el('button', 'sample-qty-step', '<span aria-hidden="true">−</span>');
  const plus = el('button', 'sample-qty-step', '<span aria-hidden="true">+</span>');
  minus.type = 'button';
  plus.type = 'button';
  minus.setAttribute('aria-label', `Decrease ${label.toLowerCase()}`);
  plus.setAttribute('aria-label', `Increase ${label.toLowerCase()}`);
  const input = el('input');
  input.type = 'number';
  input.inputMode = 'numeric';
  input.min = min;
  input.max = max;
  input.value = value;
  input.setAttribute('aria-label', label);
  const clamp = (v) => Math.max(min, Math.min(max, Number.parseInt(v, 10) || min));
  const set = (v) => {
    const next = clamp(v);
    const changed = next !== Number(input.dataset.value);
    input.value = next;
    input.dataset.value = next;
    minus.disabled = next <= min;
    plus.disabled = next >= max;
    if (changed) onChange?.(next);
  };
  input.dataset.value = clamp(value);
  minus.disabled = clamp(value) <= min;
  minus.addEventListener('click', () => set(clamp(input.value) - 1));
  plus.addEventListener('click', () => set(clamp(input.value) + 1));
  input.addEventListener('change', () => set(input.value));
  wrap.append(minus, input, plus);
  return { element: wrap, getValue: () => clamp(input.value), setValue: set };
}

/** A responsive product image. */
export function createProductImage(product, { eager = false, width = 600 } = {}) {
  const picture = el('picture');
  const img = el('img');
  img.src = `${window.hlx?.codeBasePath || ''}${product.image}`;
  img.alt = product.name;
  img.width = width;
  img.height = width;
  img.loading = eager ? 'eager' : 'lazy';
  img.decoding = 'async';
  picture.append(img);
  return picture;
}

/**
 * A product card for grids and carousels.
 * @param {object} product
 * @param {{headingLevel?: number, categoryLabel?: string, onWishlistChange?: Function}} [opts]
 */
export function createProductCard(product, { headingLevel = 3, categoryLabel = '', onWishlistChange } = {}) {
  loadSampleCommerceCSS();
  const card = el('article', 'sample-product-card');
  const url = productUrl(product);

  const media = el('a', 'sample-product-card-media');
  media.href = url;
  media.tabIndex = -1;
  media.setAttribute('aria-hidden', 'true');
  media.append(createProductImage(product));
  if (product.badge) media.append(el('span', 'sample-product-card-badge', product.badge));

  const body = el('div', 'sample-product-card-body');
  if (categoryLabel) body.append(el('p', 'sample-product-card-eyebrow', categoryLabel));
  const heading = el(`h${Math.min(Math.max(headingLevel, 2), 6)}`, 'sample-product-card-title');
  const link = el('a');
  link.href = url;
  link.textContent = product.name;
  heading.append(link);
  body.append(heading);
  const notes = product.attributes.find((a) => a.label === 'Tasting notes');
  const blurb = el('p', 'sample-product-card-text');
  blurb.textContent = notes ? notes.value : product.shortDescription;
  body.append(blurb);

  const footer = el('div', 'sample-product-card-footer');
  const price = el('p', 'sample-product-card-price');
  price.textContent = formatPrice(product.price, product.currency);
  footer.append(price, createAddToCart(product, { label: 'Add', className: 'sample-add-to-cart-compact' }));
  body.append(footer);

  card.append(media, body, createWishlistToggle(product, { onChange: onWishlistChange }));
  return card;
}
