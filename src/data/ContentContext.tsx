import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import published from '../../content/published.json';
import type { PortfolioContent } from './projects';
import { siteUrl } from './paths';
const initial = published as PortfolioContent;
const ContentContext = createContext(initial);
export const isDraftPreview = import.meta.env.DEV && new URLSearchParams(location.search).has('cms-preview');
export function portfolioHref(path: string) {
  if (!isDraftPreview || !path.startsWith('/')) return siteUrl(path);
  return `${siteUrl(path)}${path.includes('?') ? '&' : '?'}cms-preview=1`;
}
export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<PortfolioContent>(initial);
  useEffect(() => {
    if (!isDraftPreview) { setContent(initial); return; }
    let receivedLiveContent = false;
    const controller = new AbortController();
    function receive(event: MessageEvent) {
      if (event.origin !== location.origin || event.source !== window.parent || event.data?.type !== 'cms:content') return;
      receivedLiveContent = true;
      setContent(event.data.content);
    }
    window.addEventListener('message', receive);
    window.parent.postMessage({ type: 'cms:ready' }, location.origin);
    fetch('/api/content', { signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((data) => {
      if (data && !receivedLiveContent) setContent(data.content);
    }).catch(() => {});
    return () => { controller.abort(); window.removeEventListener('message', receive); };
  }, []);
  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}
export function useContent() { return useContext(ContentContext); }
