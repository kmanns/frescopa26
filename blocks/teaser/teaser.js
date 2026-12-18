import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Teaser: a rounded brand-colour banner with text and an image.
 * Rows: 1) image (optional), 2) text: eyebrow paragraph, heading, copy, links.
 * Variants: yellow (default), teal, red, maroon, cream; reverse (image left);
 * cover (image fills the banner behind the text); tall.
 * @param {Element} block The block element
 */
export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const mediaCell = cells.find((c) => c.querySelector('picture') && !c.querySelector('h1, h2, h3, h4'));
  const textCell = cells.find((c) => c !== mediaCell && c.textContent.trim());
  block.textContent = '';

  const content = document.createElement('div');
  content.className = 'teaser-content';
  if (textCell) {
    const children = [...textCell.children];
    const headingIndex = children.findIndex((el) => /^H[1-6]$/.test(el.tagName));
    children.forEach((el, i) => {
      if (headingIndex > 0 && i < headingIndex && el.tagName === 'P') el.classList.add('teaser-eyebrow');
      content.append(el);
    });
    const wrappers = [...content.querySelectorAll('.button-wrapper, .button-container')];
    if (wrappers.length > 1) {
      const actions = document.createElement('div');
      actions.className = 'teaser-actions';
      wrappers[0].before(actions);
      actions.append(...wrappers);
    }
  }
  block.append(content);

  if (mediaCell) {
    const img = mediaCell.querySelector('img');
    const media = document.createElement('div');
    media.className = 'teaser-media';
    const eager = !block.closest('.section')?.previousElementSibling;
    const picture = createOptimizedPicture(img.src, img.alt, eager, [{ media: '(min-width: 900px)', width: '1600' }, { width: '900' }]);
    if (eager) picture.querySelector('img').setAttribute('fetchpriority', 'high');
    media.append(picture);
    block.append(media);
  } else {
    block.classList.add('no-media');
  }
}
