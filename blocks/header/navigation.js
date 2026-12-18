import { getLocalizedFragmentPath, loadLocalizedFragment } from '../fragment/localized-fragment.js';

const DEFAULT_NAV_PATH = '/fragments/nav';

export function getNavigationPath(navMeta, location, languages) {
  return getLocalizedFragmentPath(DEFAULT_NAV_PATH, navMeta, location, languages);
}

export async function loadNavigation(navMeta, location, loadFragment, languages) {
  return loadLocalizedFragment(DEFAULT_NAV_PATH, navMeta, location, loadFragment, 'Navigation', languages);
}

export function getNavigationTool(href, label, location) {
  const { hash } = new URL(href, location);
  const key = hash.slice(1).toLowerCase();
  const tools = ['search', 'wishlist', 'account', 'cart'];
  if (tools.includes(key)) return key;
  const labelKey = label.toLowerCase();
  return tools.includes(labelKey) ? labelKey : null;
}
