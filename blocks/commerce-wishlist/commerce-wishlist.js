import { readBlockConfig } from '../../scripts/aem.js';
import { localPath } from '../../scripts/local-preview.js';
import {
  getProducts,
  getWishlistSkus,
  isSampleCommerce,
} from '../../scripts/sample-commerce/store.js';
import { createProductCard, loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';

/** Wishlist from the Commerce backend (wishlist drop-in). */
async function renderLive(block, startShoppingURL) {
  const [{ render }, { Wishlist }, { getProductLink }, cartApi] = await Promise.all([
    import('@dropins/storefront-wishlist/render.js'),
    import('@dropins/storefront-wishlist/containers/Wishlist.js'),
    import('../../scripts/commerce.js'),
    import('@dropins/storefront-cart/api.js'),
    import('../../scripts/initializers/wishlist.js'),
    import('../../scripts/initializers/cart.js'),
  ]);
  await render.render(Wishlist, {
    routeEmptyWishlistCTA: () => startShoppingURL,
    moveProdToCart: cartApi.addProductsToCart,
    routeProdDetailPage: (product) => getProductLink(product.urlKey, product.sku),
  })(block);
}

/** Wishlist from the sample catalog (saved in this browser). */
async function renderSample(block, startShoppingURL) {
  await loadSampleCommerceCSS();
  block.classList.add('commerce-wishlist-sample');
  const render = async () => {
    const products = await getProducts({ skus: getWishlistSkus() });
    block.textContent = '';
    if (!products.length) {
      const empty = document.createElement('div');
      empty.className = 'sample-empty';
      empty.innerHTML = '<h2>Your wishlist is empty</h2><p>Tap the heart on any product to save it for later.</p>';
      const link = document.createElement('a');
      link.className = 'button';
      link.href = localPath(startShoppingURL);
      link.textContent = 'Discover our coffee';
      empty.append(link);
      block.append(empty);
      return;
    }
    const count = document.createElement('p');
    count.className = 'commerce-wishlist-count';
    count.textContent = `${products.length} saved ${products.length === 1 ? 'item' : 'items'}`;
    const grid = document.createElement('ul');
    grid.className = 'sample-product-grid';
    products.forEach((p) => {
      const li = document.createElement('li');
      li.append(createProductCard(p, {
        headingLevel: 2,
        onWishlistChange: (added) => { if (!added) render(); },
      }));
      grid.append(li);
    });
    block.append(count, grid);
  };
  await render();
}

/**
 * Wishlist page. Config row: Start Shopping URL.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const { 'start-shopping-url': startShoppingURL = '/coffee' } = readBlockConfig(block);
  block.textContent = '';
  if (isSampleCommerce()) await renderSample(block, startShoppingURL);
  else await renderLive(block, startShoppingURL);
}
