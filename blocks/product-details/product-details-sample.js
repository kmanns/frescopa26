import { getMetadata, readBlockConfig, toClassName } from '../../scripts/aem.js';
import { localPath, sitePathname } from '../../scripts/local-preview.js';
import {
  formatPrice,
  getCatalog,
  getProduct,
  getProducts,
} from '../../scripts/sample-commerce/store.js';
import {
  createAddToCart,
  createProductCard,
  createProductImage,
  createQuantityStepper,
  createWishlistToggle,
  loadSampleCommerceCSS,
} from '../../scripts/sample-commerce/ui.js';

const TRUST_ICONS = {
  delivery: '<path d="M3 7h11v8H3zM14 10h4l3 3v2h-7z" stroke-linejoin="round"></path><circle cx="7" cy="18" r="1.6"></circle><circle cx="17.5" cy="18" r="1.6"></circle>',
  guarantee: '<path d="M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" stroke-linejoin="round"></path><path d="m9 12 2 2 4-4" stroke-linecap="round" stroke-linejoin="round"></path>',
  returns: '<path d="M4 12a8 8 0 1 1 2.3 5.6" stroke-linecap="round"></path><path d="M4 6v5h5" stroke-linecap="round" stroke-linejoin="round"></path>',
};

function trustIcon(text) {
  const l = text.toLowerCase();
  let key = 'guarantee';
  if (/deliver|ship/.test(l)) key = 'delivery';
  else if (/return|refund|trial/.test(l)) key = 'returns';
  return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">${TRUST_ICONS[key]}</svg>`;
}

function readTrustBadges(block) {
  const row = [...block.querySelectorAll(':scope > div')]
    .find((r) => toClassName(r.children[0]?.textContent) === 'trust');
  const cell = row?.children[1];
  if (!cell) return [];
  const items = cell.querySelectorAll('li, p');
  const texts = items.length ? [...items].map((item) => item.textContent) : [cell.textContent];
  return texts.map((t) => t.trim()).filter(Boolean);
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setJsonLd(product, url) {
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    description: product.shortDescription,
    image: new URL(product.image, window.location.origin).href,
    brand: { '@type': 'Brand', name: 'Fréscopa' },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: product.currency,
      availability: product.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url,
    },
  });
  document.head.append(script);
}

/**
 * Product detail page from the sample catalog. The product is the page's `sku`
 * metadata (or a "SKU" block row, or the last part of the URL). Optional rows:
 * Trust (badges), Related Heading.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  await loadSampleCommerceCSS();
  const config = readBlockConfig(block);
  const trustBadges = readTrustBadges(block);
  const key = getMetadata('sku') || config.sku || config.defaultsku
    || sitePathname().split('/').filter(Boolean).pop();
  const product = await getProduct(key);
  block.textContent = '';
  block.classList.add('product-details--sample');

  if (!product) {
    const empty = el('div', 'sample-empty');
    empty.append(el('p', '', 'This product is no longer available.'));
    const link = el('a', 'button', 'Browse coffee');
    link.href = localPath('/coffee');
    empty.append(link);
    block.append(empty);
    return;
  }

  const { categories } = await getCatalog();
  const category = categories.find((c) => c.id === product.category);

  // breadcrumb
  const crumbs = el('nav', 'pdp-sample-breadcrumb');
  crumbs.setAttribute('aria-label', 'Breadcrumb');
  const ol = el('ol');
  [['Home', '/'], [category?.label, category?.page]].forEach(([label, href]) => {
    if (!label) return;
    const li = el('li');
    const a = el('a', '', label);
    a.href = localPath(href);
    li.append(a);
    ol.append(li);
  });
  const current = el('li', '', product.name);
  current.setAttribute('aria-current', 'page');
  ol.append(current);
  crumbs.append(ol);

  // gallery
  const gallery = el('div', 'pdp-sample-gallery');
  const stage = el('div', 'pdp-sample-stage');
  stage.append(createProductImage(product, { eager: true, width: 900 }));
  if (product.badge) stage.append(el('span', 'sample-product-card-badge', product.badge));
  gallery.append(stage);

  // buy box
  const info = el('div', 'pdp-sample-info');
  if (category) info.append(el('p', 'pdp-sample-eyebrow', category.label));
  info.append(el('h1', 'pdp-sample-title', product.name));
  const priceRow = el('div', 'pdp-sample-price');
  priceRow.append(el('span', 'pdp-sample-price-value', formatPrice(product.price, product.currency)));
  if (product.regularPrice > product.price) {
    priceRow.append(el('s', 'pdp-sample-price-regular', formatPrice(product.regularPrice, product.currency)));
  }
  priceRow.append(el('span', `pdp-sample-stock${product.inStock ? '' : ' is-out'}`, product.inStock ? 'In stock' : 'Out of stock'));
  info.append(priceRow);
  info.append(el('p', 'pdp-sample-lede', product.shortDescription));

  const highlights = product.attributes.slice(0, 3);
  if (highlights.length) {
    const dl = el('dl', 'pdp-sample-highlights');
    highlights.forEach(({ label, value }) => {
      const item = el('div');
      item.append(el('dt', '', label), el('dd', '', value));
      dl.append(item);
    });
    info.append(dl);
  }

  const actions = el('div', 'pdp-sample-actions');
  const qty = createQuantityStepper(1);
  const addToCart = createAddToCart(product, { getQuantity: qty.getValue });
  addToCart.classList.add('pdp-sample-add');
  actions.append(qty.element, addToCart, createWishlistToggle(product, { withLabel: true }));
  info.append(actions);

  if (product.price < 35 && product.inStock) {
    info.append(el('p', 'pdp-sample-shipping', 'Free shipping on orders over $35.'));
  }

  if (trustBadges.length) {
    const list = el('ul', 'pdp-sample-trust');
    trustBadges.forEach((text) => {
      const li = el('li');
      li.innerHTML = trustIcon(text);
      li.append(el('span', '', text));
      list.append(li);
    });
    info.append(list);
  }

  const main = el('div', 'pdp-sample-main');
  main.append(gallery, info);

  // details
  const details = el('div', 'pdp-sample-details');
  const about = el('section', 'pdp-sample-about');
  about.append(el('h2', '', 'About this product'), el('p', '', product.description));
  details.append(about);
  if (product.attributes.length) {
    const specs = el('section', 'pdp-sample-specs');
    specs.append(el('h2', '', 'Details'));
    const dl = el('dl');
    [...product.attributes, { label: 'SKU', value: product.sku }].forEach(({ label, value }) => {
      const row = el('div');
      row.append(el('dt', '', label), el('dd', '', value));
      dl.append(row);
    });
    specs.append(dl);
    details.append(specs);
  }

  block.append(crumbs, main, details);

  // related products from the same category
  const related = (await getProducts({ categories: [product.category] }))
    .filter((p) => p.sku !== product.sku).slice(0, 4);
  if (related.length) {
    const section = el('section', 'pdp-sample-related');
    section.append(el('h2', '', config['related-heading'] || 'You may also like'));
    const grid = el('ul', 'sample-product-grid');
    related.forEach((p) => {
      const li = el('li');
      li.append(createProductCard(p, { headingLevel: 3 }));
      grid.append(li);
    });
    section.append(grid);
    block.append(section);
  }

  if (!getMetadata('og:title') || document.title === 'Product') {
    document.title = `${product.name} | Fréscopa`;
  }
  setJsonLd(product, window.location.href);
}
