import { isSampleCommerce } from '../../scripts/sample-commerce/store.js';

/**
 * Renders with the Adobe Commerce drop-ins when the site has a commerce backend
 * configured, otherwise from the sample catalog (scripts/sample-commerce/).
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  const { default: render } = isSampleCommerce()
    ? await import('./commerce-login-sample.js')
    : await import('./commerce-login-live.js');
  return render(block);
}

export {
  CUSTOMER_CREATE_PATH,
  buildAuthCard,
  getReturnPath,
  stabilizePasswordInput,
  syncAriaInvalid,
  withReturnUrl,
} from './auth-card.js';
