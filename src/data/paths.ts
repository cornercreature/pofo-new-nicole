const base = import.meta.env.BASE_URL;

export function siteUrl(path: string) {
  return path.startsWith('/') && !path.startsWith('//') ? base + path.slice(1) : path;
}

export function sitePathname() {
  const pathname = window.location.pathname;
  const local = pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  return '/' + local.replace(/^\/|\/$/g, '');
}

export function mediaSrcSet(srcSet?: string) {
  return srcSet?.replace(/(^|,\s*)(\/(?!\/)[^\s,]*)/g, (_, separator, url) => separator + siteUrl(url));
}
