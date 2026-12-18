import { readBlockConfig } from '../../scripts/aem.js';
import { getCatalog, getProducts } from '../../scripts/sample-commerce/store.js';
import { createProductCard, loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'name', label: 'Name: A to Z' },
];

const sorters = {
  featured: (a, b) => Number(!!b.badge) - Number(!!a.badge),
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
};

const isTrue = (value) => String(value).trim().toLowerCase() === 'true';

/**
 * Product listing from the sample catalog: category filter chips, sort and a
 * product grid. Config rows: Category (one or more category ids, comma
 * separated; "urlPath" also works), Hide Sort, Hide Result Count, Page Size.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  await loadSampleCommerceCSS();
  const config = readBlockConfig(block);
  const { categories } = await getCatalog();
  const wanted = String(config.category || config.urlpath || '')
    .split(',').map((c) => c.trim().toLowerCase()).filter(Boolean);
  const scoped = wanted.length
    ? categories.filter((c) => wanted.includes(c.id) || wanted.includes(c.label.toLowerCase()))
    : categories;
  const products = await getProducts({ categories: scoped.map((c) => c.id) });
  const pageSize = Number.parseInt(config.pagesize, 10) || 0;
  const labelOf = (id) => categories.find((c) => c.id === id)?.label || '';

  // Card titles sit one level below the nearest heading above the block.
  const headingsAbove = [];
  [...document.querySelectorAll('main h1, main h2, main h3, main h4, main h5, main .product-list-page')]
    .some((el) => {
      if (el === block) return true;
      if (/^H[1-5]$/.test(el.tagName)) headingsAbove.push(el);
      return false;
    });
  const headingLevel = Math.min((Number(headingsAbove.at(-1)?.tagName.slice(1)) || 1) + 1, 6);

  block.textContent = '';
  block.classList.add('product-list-page--sample');

  const toolbar = document.createElement('div');
  toolbar.className = 'plp-toolbar';
  const count = document.createElement('p');
  count.className = 'plp-count';
  count.setAttribute('role', 'status');
  count.setAttribute('aria-live', 'polite');

  let activeCategory = '';
  let activeSort = 'featured';

  const chips = document.createElement('div');
  chips.className = 'plp-chips';
  chips.setAttribute('role', 'group');
  chips.setAttribute('aria-label', 'Filter by category');
  if (scoped.length > 1) {
    [{ id: '', label: 'All' }, ...scoped].forEach((c) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'plp-chip';
      chip.dataset.category = c.id;
      chip.textContent = c.label;
      chip.setAttribute('aria-pressed', String(c.id === activeCategory));
      chips.append(chip);
    });
  }

  const sortWrap = document.createElement('label');
  sortWrap.className = 'plp-sort';
  sortWrap.innerHTML = '<span>Sort by</span>';
  const select = document.createElement('select');
  SORTS.forEach((s) => select.append(new Option(s.label, s.id)));
  sortWrap.append(select);

  toolbar.append(chips, count);
  if (!isTrue(config['hide-sort'])) toolbar.append(sortWrap);
  if (isTrue(config['hide-result-count'])) count.classList.add('plp-count--hidden');

  const grid = document.createElement('ul');
  grid.className = 'sample-product-grid';

  const render = () => {
    const list = products
      .filter((p) => !activeCategory || p.category === activeCategory)
      .sort(sorters[activeSort]);
    const shown = pageSize ? list.slice(0, pageSize) : list;
    grid.replaceChildren(...shown.map((p) => {
      const li = document.createElement('li');
      li.append(createProductCard(p, {
        headingLevel,
        categoryLabel: scoped.length > 1 ? labelOf(p.category) : '',
      }));
      return li;
    }));
    count.textContent = `${list.length} ${list.length === 1 ? 'product' : 'products'}`;
  };

  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('.plp-chip');
    if (!chip) return;
    activeCategory = chip.dataset.category;
    chips.querySelectorAll('.plp-chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    render();
  });
  select.addEventListener('change', () => {
    activeSort = select.value;
    render();
  });

  block.append(toolbar, grid);
  render();
}
