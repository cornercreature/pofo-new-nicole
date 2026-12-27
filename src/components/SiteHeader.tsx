import { sitePathname } from '../data/paths';
import { AboutPanel } from './AboutPanel';
import type { AboutPanelController } from '../hooks/useAboutPanel';
import { useContent, portfolioHref } from '../data/ContentContext';

export function SiteHeader({ about }: { about: AboutPanelController }) {
  const { site } = useContent();
  return (
    <header className="site-header">
      <div className="about-control" onPointerEnter={about.onPointerEnter} onPointerLeave={about.onPointerLeave} onFocus={about.onFocus} onBlur={about.onBlur}>
        <button
          type="button"
          className="site-name"
          ref={about.triggerRef}
          aria-controls="about-panel"
          aria-expanded={about.isOpen}
          aria-pressed={about.isPinned}
          onClick={about.togglePin}
        >
          {about.isOpen
          ? site.expandedName
          : site.name}
        </button>
        <AboutPanel isOpen={about.isOpen} />
      </div>
      <nav className="site-nav" aria-label="Main navigation">
        <a href={portfolioHref('/')} aria-current={sitePathname() === '/' ? 'page' : undefined}>{site.workLabel}</a>
        <a href={portfolioHref('/play')} aria-current={sitePathname() === '/play' ? 'page' : undefined}>{site.playLabel}</a>
      </nav>
    </header>
  );
}
