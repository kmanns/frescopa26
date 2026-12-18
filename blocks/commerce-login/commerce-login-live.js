import { SignIn } from '@dropins/storefront-auth/containers/SignIn.js';
import { render as authRenderer } from '@dropins/storefront-auth/render.js';
import { checkIsAuthenticated } from '../../scripts/commerce.js';
import {
  CUSTOMER_CREATE_PATH,
  buildAuthCard,
  getReturnPath,
  stabilizePasswordInput,
  syncAriaInvalid,
  withReturnUrl,
} from './auth-card.js';

// Initialize
import '../../scripts/initializers/auth.js';

export default async function decorate(block) {
  if (checkIsAuthenticated()) {
    window.location.href = getReturnPath();
  } else {
    const formContainer = buildAuthCard(block);
    syncAriaInvalid(block);
    stabilizePasswordInput(block);
    await authRenderer.render(SignIn, {
      // lets unconfirmed customers resend the confirmation email from here
      enableEmailConfirmation: true,
      renderSignUpLink: true,
      routeSignUp: () => withReturnUrl(CUSTOMER_CREATE_PATH),
      routeRedirectOnSignIn: () => getReturnPath(),
    })(formContainer);
  }
}
