import { readBlockConfig } from '../../scripts/aem.js';
import { localPath } from '../../scripts/local-preview.js';
import {
  formatPrice,
  getCart,
  isInWishlist,
  isSignedIn,
  placeOrder,
  removeCartItem,
  toggleWishlist,
  updateCartItem,
} from '../../scripts/sample-commerce/store.js';
import {
  createProductImage,
  createQuantityStepper,
  loadSampleCommerceCSS,
  showToast,
} from '../../scripts/sample-commerce/ui.js';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function summaryRow(label, value, className = '') {
  const row = el('div', `cart-sample-summary-row ${className}`.trim());
  row.append(el('dt', '', label), el('dd', '', value));
  return row;
}

/**
 * Cart page from the sample catalog: line items with quantity and remove, an
 * order summary and a demo checkout that places a sample order (no payment).
 * Config rows: Start Shopping URL, Enable Item Quantity Update, Enable Item Remove.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  await loadSampleCommerceCSS();
  const {
    'start-shopping-url': startShoppingURL = '/coffee',
    'enable-item-quantity-update': enableQty = 'true',
    'enable-item-remove': enableRemove = 'true',
  } = readBlockConfig(block);
  block.textContent = '';
  block.classList.add('commerce-cart--sample');

  const render = async () => {
    const cart = await getCart();
    block.textContent = '';

    if (!cart.items.length) {
      const empty = el('div', 'sample-empty');
      empty.append(el('h2', '', 'Your cart is empty'));
      empty.append(el('p', '', 'Find a roast you love, or a machine to brew it with.'));
      const link = el('a', 'button', 'Start shopping');
      link.href = localPath(startShoppingURL || '/coffee');
      empty.append(link);
      block.append(empty);
      return;
    }

    const layout = el('div', 'cart-sample-layout');
    const list = el('ul', 'cart-sample-items');
    list.setAttribute('aria-label', 'Items in your cart');
    cart.items.forEach((item) => {
      const li = el('li', 'cart-sample-item');
      const media = el('a', 'cart-sample-item-media');
      media.href = item.url;
      media.tabIndex = -1;
      media.setAttribute('aria-hidden', 'true');
      media.append(createProductImage(item, { width: 160 }));

      const body = el('div', 'cart-sample-item-body');
      const title = el('h3', 'cart-sample-item-title');
      const link = el('a', '', item.name);
      link.href = item.url;
      title.append(link);
      body.append(title, el('p', 'cart-sample-item-unit', `${formatPrice(item.price)} each`));

      const controls = el('div', 'cart-sample-item-controls');
      if (enableQty !== 'false') {
        const qty = createQuantityStepper(item.quantity, {
          label: `Quantity for ${item.name}`,
          onChange: async (value) => {
            await updateCartItem(item.sku, value);
            render();
          },
        });
        controls.append(qty.element);
      } else {
        controls.append(el('span', 'cart-sample-item-qty', `Qty ${item.quantity}`));
      }
      if (!isInWishlist(item.sku)) {
        const save = el('button', 'cart-sample-link', 'Save for later');
        save.type = 'button';
        save.addEventListener('click', async () => {
          toggleWishlist(item.sku);
          await removeCartItem(item.sku);
          showToast(`${item.name} moved to your wishlist.`, { label: 'View wishlist', href: '/wishlist' });
          render();
        });
        controls.append(save);
      }
      if (enableRemove !== 'false') {
        const remove = el('button', 'cart-sample-link', 'Remove');
        remove.type = 'button';
        remove.setAttribute('aria-label', `Remove ${item.name}`);
        remove.addEventListener('click', async () => {
          await removeCartItem(item.sku);
          showToast(`${item.name} removed from your cart.`);
          render();
        });
        controls.append(remove);
      }
      body.append(controls);

      li.append(media, body, el('p', 'cart-sample-item-total', formatPrice(item.rowTotal)));
      list.append(li);
    });

    const aside = el('aside', 'cart-sample-summary');
    aside.setAttribute('aria-label', 'Order summary');
    aside.append(el('h2', '', 'Order summary'));
    const remaining = cart.freeShippingFrom - cart.subtotal;
    const progress = el('div', 'cart-sample-shipping');
    progress.append(el('p', '', remaining > 0
      ? `You're ${formatPrice(remaining)} away from free shipping.`
      : 'You\'ve unlocked free shipping.'));
    const bar = el('div', 'cart-sample-shipping-bar');
    bar.style.setProperty('--progress', `${Math.min(100, (cart.subtotal / cart.freeShippingFrom) * 100)}%`);
    progress.append(bar);
    aside.append(progress);

    const dl = el('dl', 'cart-sample-summary-list');
    dl.append(
      summaryRow(`Subtotal (${cart.totalQuantity} ${cart.totalQuantity === 1 ? 'item' : 'items'})`, formatPrice(cart.subtotal)),
      summaryRow('Shipping', cart.shipping ? formatPrice(cart.shipping) : 'Free'),
      summaryRow('Estimated tax', formatPrice(cart.tax)),
      summaryRow('Total', formatPrice(cart.total), 'is-total'),
    );
    aside.append(dl);

    const checkout = el('button', 'button cart-sample-checkout', 'Checkout');
    checkout.type = 'button';
    checkout.addEventListener('click', async () => {
      checkout.disabled = true;
      const order = await placeOrder();
      if (!order) return;
      block.textContent = '';
      const done = el('div', 'cart-sample-confirmation');
      done.setAttribute('tabindex', '-1');
      done.append(el('p', 'cart-sample-eyebrow', 'Order placed'));
      done.append(el('h2', '', 'Thank you! Your coffee is on its way.'));
      done.append(el('p', '', `Order ${order.number} · ${formatPrice(order.total)}. This is a demo store, so no payment was taken and nothing will ship.`));
      const actions = el('div', 'cart-sample-confirmation-actions');
      const account = el('a', 'button', isSignedIn() ? 'View your orders' : 'Sign in to see your orders');
      account.href = localPath(isSignedIn() ? '/customer/account' : '/customer/login?returnUrl=/customer/account');
      const more = el('a', 'button secondary', 'Keep shopping');
      more.href = localPath(startShoppingURL || '/coffee');
      actions.append(account, more);
      done.append(actions);
      block.append(done);
      done.focus();
    });
    aside.append(checkout, el('p', 'sample-note', 'Demo store: checkout places a sample order without payment.'));

    layout.append(list, aside);
    block.append(layout);
  };

  await render();
}
