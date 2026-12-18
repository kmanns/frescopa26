/**
 * Local preview support.
 *
 * The local development server serves workspace pages under /content/ (for example
 * /content/coffee for the /coffee page). Site-relative paths such as /coffee or
 * /fragments/nav only exist under that prefix there, so this module maps them.
 * On aem.page / aem.live (and on localhost outside /content/) nothing changes.
 */

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const CODE_PATHS = /^\/(scripts|blocks|styles|icons|images|fonts|plugins|tools|__internal__)\//;

export const CONTENT_PREFIX = LOCAL_HOSTS.includes(window.location.hostname)
  && window.location.pathname.startsWith('/content/') ? '/content' : '';

/**
 * Maps a site path (e.g. /coffee, /) to the path the current server serves it at.
 * @param {string} path A site-relative path, optionally with search and hash
 * @returns {string} The path to use for links, navigation and fragment fetches
 */
export function localPath(path) {
  if (!CONTENT_PREFIX || typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    return path;
  }
  if (path.startsWith(`${CONTENT_PREFIX}/`) || CODE_PATHS.test(path)) return path;
  const url = new URL(path, window.location.origin);
  const pathname = url.pathname === '/' ? '/index' : url.pathname.replace(/\/$/, '');
  return `${CONTENT_PREFIX}${pathname}${url.search}${url.hash}`;
}

/**
 * The site path of the current page (the local prefix removed).
 * @returns {string}
 */
export function sitePathname() {
  const { pathname } = window.location;
  if (!CONTENT_PREFIX) return pathname;
  const path = pathname.slice(CONTENT_PREFIX.length) || '/';
  return path === '/index' ? '/' : path;
}

/**
 * On the local preview, rewrites same-origin site links when they are followed,
 * so authored links (/coffee) and links built by code (/cart) open the workspace page.
 */
export function installLocalLinkRewriter() {
  if (!CONTENT_PREFIX) return;
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href]');
    if (!link || link.target === '_blank' || link.hasAttribute('download')) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    const mapped = localPath(`${url.pathname}${url.search}${url.hash}`);
    if (mapped !== `${url.pathname}${url.search}${url.hash}`) link.href = mapped;
  }, true);
}
