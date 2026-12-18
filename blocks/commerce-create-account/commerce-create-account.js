import { isSampleCommerce } from '../../scripts/sample-commerce/store.js';

/**
 * Renders with the Adobe Commerce drop-ins when the site has a commerce backend
 * configured, otherwise from the sample catalog (scripts/sample-commerce/).
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const { default: render } = isSampleCommerce()
    ? await import('./commerce-create-account-sample.js')
    : await import('./commerce-create-account-live.js');
  return render(block);
}
