import { readBlockConfig } from '../../scripts/aem.js';
import { getProducts, isSampleCommerce } from '../../scripts/sample-commerce/store.js';
import { createProductCard, loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';

const ARROW = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m9 6 6 6-6 6" stroke-linecap="round" stroke-linejoin="round"></path></svg>';

const list = (value) => String(value || '').split(',').map((v) => v.trim()).filter(Boolean);

/**
 * A scrollable row of product cards. Config rows: SKUs (comma separated, in
 * order) or Category (one or more category ids), and Limit.
 * Renders from the sample catalog; with a live Commerce backend, the cards come
 * from the same catalog file until a product recommendations unit replaces it.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const config = readBlockConfig(block);
  block.textContent = '';
  await loadSampleCommerceCSS();
  const limit = Number.parseInt(config.limit, 10) || 8;
  const filter = { skus: list(config.skus), categories: list(config.category) };
  const products = (await getProducts(filter)).slice(0, limit);
  if (!products.length) return;

  // card headings sit one level below the section heading
  const section = block.closest('.section');
  const heading = section?.querySelector('h2, h3');
  const headingLevel = heading ? Number(heading.tagName.slice(1)) + 1 : 3;

  const track = document.createElement('ul');
  track.className = 'product-carousel-track';
  track.tabIndex = 0;
  track.setAttribute('aria-label', heading?.textContent.trim() || 'Featured products');
  products.forEach((p) => {
    const li = document.createElement('li');
    li.append(createProductCard(p, { headingLevel }));
    track.append(li);
  });

  const controls = document.createElement('div');
  controls.className = 'product-carousel-controls';
  ['prev', 'next'].forEach((dir) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `product-carousel-${dir}`;
    button.innerHTML = ARROW;
    button.setAttribute('aria-label', dir === 'prev' ? 'Previous products' : 'Next products');
    button.addEventListener('click', () => {
      const step = track.clientWidth * 0.8;
      track.scrollBy({ left: dir === 'prev' ? -step : step, behavior: 'smooth' });
    });
    controls.append(button);
  });
  const update = () => {
    controls.querySelector('.product-carousel-prev').disabled = track.scrollLeft <= 4;
    controls.querySelector('.product-carousel-next').disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
  };
  track.addEventListener('scroll', update, { passive: true });

  block.append(track, controls);
  requestAnimationFrame(update);
  block.dataset.source = isSampleCommerce() ? 'sample' : 'catalog-file';
}
