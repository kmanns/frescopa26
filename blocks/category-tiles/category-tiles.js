import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Category tiles: one row per category with an illustration and a linked title
 * (plus optional short text). The whole tile is clickable.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const ul = document.createElement('ul');
  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    const img = row.querySelector('img');
    const link = row.querySelector('a');
    const title = row.querySelector('h2, h3, h4, h5, h6, strong') || link;
    const text = [...row.querySelectorAll('p')].find((p) => !p.querySelector('a, picture') && p.textContent.trim());

    const tile = document.createElement('a');
    tile.className = 'category-tile';
    tile.href = link?.getAttribute('href') || '#';
    if (img) {
      const media = document.createElement('span');
      media.className = 'category-tile-media';
      media.append(createOptimizedPicture(img.src, '', false, [{ width: '400' }]));
      tile.append(media);
    }
    const name = document.createElement('span');
    name.className = 'category-tile-title';
    name.textContent = (title?.textContent || link?.textContent || '').trim();
    tile.append(name);
    if (text) {
      const desc = document.createElement('span');
      desc.className = 'category-tile-text';
      desc.textContent = text.textContent.trim();
      tile.append(desc);
    }
    li.append(tile);
    ul.append(li);
  });
  block.replaceChildren(ul);
}
