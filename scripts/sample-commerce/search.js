/**
 * Product search dialog for the sample store (opened from the header search icon).
 * Searches the sample catalog as you type; Enter opens the first result.
 */
import { localPath } from '../local-preview.js';
import {
  formatPrice,
  getCatalog,
  productUrl,
  searchProducts,
} from './store.js';
import { createProductImage, loadSampleCommerceCSS } from './ui.js';

const SUGGESTIONS = ['Espresso', 'Dark roast', 'Pods', 'Tea', 'Mug'];
let dialog;
let input;
let results;
let status;
let lastTrigger;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function renderResults() {
  const phrase = input.value.trim();
  results.textContent = '';
  if (!phrase) {
    const { categories } = await getCatalog();
    const wrap = el('div', 'sample-search-start');
    wrap.append(el('p', 'sample-search-label', 'Popular searches'));
    const chips = el('div', 'sample-search-chips');
    SUGGESTIONS.forEach((term) => {
      const chip = el('button', 'plp-chip', term);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        input.value = term;
        renderResults();
        input.focus();
      });
      chips.append(chip);
    });
    wrap.append(chips, el('p', 'sample-search-label', 'Shop by category'));
    const cats = el('ul', 'sample-search-categories');
    [...new Map(categories.map((c) => [c.page, c])).values()].forEach((c) => {
      const li = el('li');
      const a = el('a', '', c.page === '/coffee' ? 'Coffee' : c.label);
      a.href = localPath(c.page);
      li.append(a);
      cats.append(li);
    });
    wrap.append(cats);
    results.append(wrap);
    status.textContent = '';
    return;
  }
  const products = await searchProducts(phrase);
  status.textContent = products.length
    ? `${products.length} ${products.length === 1 ? 'product' : 'products'} found`
    : `No products match “${phrase}”`;
  if (!products.length) {
    results.append(el('p', 'sample-search-empty', `No products match “${phrase}”. Try “espresso”, “tea” or “mug”.`));
    return;
  }
  const list = el('ul', 'sample-search-results');
  products.slice(0, 8).forEach((p) => {
    const li = el('li');
    const a = el('a', 'sample-search-result');
    a.href = productUrl(p);
    const text = el('span', 'sample-search-result-text');
    text.append(el('span', 'sample-search-result-name', p.name), el('span', 'sample-search-result-desc', p.shortDescription));
    a.append(createProductImage(p, { width: 72 }), text, el('span', 'sample-search-result-price', formatPrice(p.price)));
    li.append(a);
    list.append(li);
  });
  results.append(list);
}

function build() {
  dialog = el('dialog', 'sample-search');
  dialog.setAttribute('aria-label', 'Search products');
  const form = el('form', 'sample-search-form');
  form.setAttribute('role', 'search');
  const label = el('label', 'sample-search-input');
  label.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.2-3.2" stroke-linecap="round"></path></svg>';
  input = el('input');
  input.type = 'search';
  input.placeholder = 'Search coffee, tea, machines…';
  input.setAttribute('aria-label', 'Search products');
  input.autocomplete = 'off';
  label.append(input);
  const close = el('button', 'sample-search-close');
  close.type = 'button';
  close.setAttribute('aria-label', 'Close search');
  close.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" stroke-linecap="round"></path></svg>';
  close.addEventListener('click', () => dialog.close());
  form.append(label, close);
  status = el('p', 'sample-search-status');
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  results = el('div', 'sample-search-body');
  dialog.append(form, status, results);
  document.body.append(dialog);

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(renderResults, 120);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const first = results.querySelector('a.sample-search-result');
    if (first) first.click();
  });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('sample-search-open');
    lastTrigger?.focus();
  });
}

/**
 * Opens the search dialog.
 * @param {Element} [trigger] The element to return focus to on close
 */
export default async function openSearch(trigger) {
  await loadSampleCommerceCSS();
  if (!dialog) build();
  lastTrigger = trigger;
  dialog.showModal();
  document.body.classList.add('sample-search-open');
  input.select();
  renderResults();
}
