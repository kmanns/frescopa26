import { events } from '@dropins/tools/event-bus.js';
import { readBlockConfig } from '../../scripts/aem.js';
import { localPath } from '../../scripts/local-preview.js';
import {
  formatPrice,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../../scripts/sample-commerce/store.js';
import {
  createProductImage,
  createQuantityStepper,
  loadSampleCommerceCSS,
} from '../../scripts/sample-commerce/ui.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * Mini cart (header drawer) from the sample cart. Re-renders on cart/data.
 * Config rows: Cart URL, Start Shopping URL.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  await loadSampleCommerceCSS();
  const {
    'cart-url': cartURL = '/cart',
    'start-shopping-url': startShoppingURL = '/coffee',
  } = readBlockConfig(block);
  block.textContent = '';
  block.classList.add('commerce-mini-cart--sample');

  const render = (cart) => {
    block.textContent = '';
    if (!cart?.items?.length) {
      const empty = el('div', 'minicart-sample-empty');
      empty.append(el('p', '', 'Your cart is empty.'));
      const link = el('a', 'button', 'Start shopping');
      link.href = localPath(startShoppingURL || '/coffee');
      empty.append(link);
      block.append(empty);
      return;
    }
    const list = el('ul', 'minicart-sample-items');
    cart.items.forEach((item) => {
      const li = el('li', 'minicart-sample-item');
      li.append(createProductImage(item, { width: 96 }));
      const body = el('div', 'minicart-sample-item-body');
      const name = el('a', 'minicart-sample-item-name', item.name);
      name.href = item.url;
      body.append(name, el('p', 'minicart-sample-item-price', formatPrice(item.rowTotal)));
      const controls = el('div', 'minicart-sample-item-controls');
      const qty = createQuantityStepper(item.quantity, {
        label: `Quantity for ${item.name}`,
        onChange: (value) => updateCartItem(item.sku, value),
      });
      const remove = el('button', 'cart-sample-link', 'Remove');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove ${item.name}`);
      remove.addEventListener('click', () => removeCartItem(item.sku));
      controls.append(qty.element, remove);
      body.append(controls);
      li.append(body);
      list.append(li);
    });
    const footer = el('div', 'minicart-sample-footer');
    const subtotal = el('p', 'minicart-sample-subtotal');
    subtotal.append(el('span', '', 'Subtotal'), el('strong', '', formatPrice(cart.subtotal)));
    const view = el('a', 'button', 'View cart & checkout');
    view.href = localPath(cartURL || '/cart');
    footer.append(subtotal, view);
    block.append(list, footer);
  };

  render(await getCart());
  events.on('cart/data', render);
}
