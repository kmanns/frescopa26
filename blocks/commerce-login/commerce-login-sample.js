import { localPath } from '../../scripts/local-preview.js';
import { isSignedIn, signIn } from '../../scripts/sample-commerce/store.js';
import { loadSampleCommerceCSS } from '../../scripts/sample-commerce/ui.js';
import {
  CUSTOMER_CREATE_PATH,
  buildAuthCard,
  getReturnPath,
  withReturnUrl,
} from './auth-card.js';

let fieldId = 0;

/**
 * A labelled form field for the sample auth forms.
 * @returns {HTMLDivElement}
 */
export function authField(label, input) {
  fieldId += 1;
  const wrap = document.createElement('div');
  wrap.className = 'auth-sample-field';
  const id = `auth-sample-${input.name}-${fieldId}`;
  const lab = document.createElement('label');
  lab.htmlFor = id;
  lab.textContent = label;
  const field = document.createElement('input');
  Object.assign(field, { id, required: true, ...input });
  wrap.append(lab, field);
  return wrap;
}

export function demoNote(text) {
  const note = document.createElement('p');
  note.className = 'sample-note auth-sample-demo';
  note.textContent = text;
  return note;
}

/**
 * Sign-in form for the sample store: any email and password sign in a demo shopper
 * (stored in this browser only).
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
  form.noValidate = false;
  form.append(
    authField('Email', { type: 'email', name: 'email', autocomplete: 'email' }),
    authField('Password', { type: 'password', name: 'password', autocomplete: 'current-password' }),
  );
  const submit = document.createElement('button');
  submit.type = 'submit';
  submit.className = 'button auth-sample-submit';
  submit.textContent = 'Sign in';
  form.append(submit);

  const signUp = document.createElement('p');
  signUp.className = 'auth-sample-switch';
  signUp.append('New to Fréscopa? ');
  const link = document.createElement('a');
  link.href = localPath(withReturnUrl(CUSTOMER_CREATE_PATH));
  link.textContent = 'Create an account';
  signUp.append(link);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    signIn({ email: String(data.get('email')).trim() });
    const returnPath = getReturnPath();
    window.location.href = localPath(returnPath === '/' ? '/customer/account' : returnPath);
  });

  container.append(form, signUp, demoNote('Demo store: any email and password will sign you in. Your details stay in this browser.'));
}
