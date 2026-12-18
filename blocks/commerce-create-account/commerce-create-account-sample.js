import { localPath } from '../../scripts/local-preview.js';
import { CUSTOMER_LOGIN_PATH } from '../../scripts/commerce.js';
import { isSignedIn, signIn } from '../../scripts/sample-commerce/store.js';
import { loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';
import { buildAuthCard, getReturnPath, withReturnUrl } from '../commerce-login/auth-card.js';
import { authField, demoNote } from '../commerce-login/commerce-login-sample.js';

/**
 * Create-account form for the sample store: creates a demo shopper in this browser.
 * @param {Element} block The block element
 */
export default async function decorate(block) {
  if (isSignedIn()) {
    window.location.href = localPath(getReturnPath());
    return;
  }
  await loadSampleCommerceCSS();
  const container = buildAuthCard(block);
  block.classList.add('commerce-auth--sample');

  const form = document.createElement('form');
  form.className = 'auth-sample-form';
  const names = document.createElement('div');
  names.className = 'auth-sample-row';
  names.append(
    authField('First name', { type: 'text', name: 'firstName', autocomplete: 'given-name' }),
    authField('Last name', { type: 'text', name: 'lastName', autocomplete: 'family-name' }),
  );
  form.append(
    names,
    authField('Email', { type: 'email', name: 'email', autocomplete: 'email' }),
    authField('Password', {
      type: 'password', name: 'password', autocomplete: 'new-password', minLength: 8,
    }),
  );
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button auth-sample-submit';
  submit.textContent = 'Create account';
  form.append(submit);

  const signInLink = document.createElement('p');
  signInLink.className = 'auth-sample-switch';
  signInLink.append('Already have an account? ');
  const link = document.createElement('a');
  link.href = localPath(withReturnUrl(CUSTOMER_LOGIN_PATH));
  link.textContent = 'Sign in';
  signInLink.append(link);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    signIn({
      email: String(data.get('email')).trim(),
      firstName: String(data.get('firstName')).trim(),
      lastName: String(data.get('lastName')).trim(),
    });
    const returnPath = getReturnPath();
    window.location.href = localPath(returnPath === '/' ? '/customer/account' : returnPath);
  });

  container.append(form, signInLink, demoNote('Demo store: your account is saved in this browser only.'));
}
