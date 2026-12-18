import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Feature rows: alternating image + text rows. Each row has an image cell and a
 * text cell (heading, an optional bold lead-in, copy). Variant "numbered" adds
 * 01, 02… before each heading.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const numbered = block.classList.contains('numbered');
  [...block.children].forEach((row, i) => {
    row.className = 'feature-row';
    [...row.children].forEach((cell) => {
      const img = cell.querySelector('img');
      if (img && !cell.querySelector('h2, h3, h4')) {
        cell.className = 'feature-row-media';
        img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ media: '(min-width: 900px)', width: '1200' }, { width: '750' }]));
      } else {
        cell.className = 'feature-row-text';
        const lead = cell.querySelector(':scope > p:first-of-type > strong:only-child');
        if (lead) lead.parentElement.classList.add('feature-row-lead');
        cell.querySelectorAll(':scope > p > strong:only-child').forEach((s) => {
          if (s.parentElement !== lead?.parentElement) s.parentElement.classList.add('feature-row-subhead');
        });
        if (numbered) {
          const num = document.createElement('span');
          num.className = 'feature-row-number';
          num.textContent = String(i + 1).padStart(2, '0');
          num.setAttribute('aria-hidden', 'true');
          cell.prepend(num);
        }
      }
    });
  });
}
