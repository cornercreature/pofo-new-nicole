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
        <a href={portfolioHref('/')} aria-current={window.location.pathname === '/' ? 'page' : undefined}>{site.workLabel}</a>
        <a href={portfolioHref('/play')} aria-current={window.location.pathname.replace(/\/$/, '') === '/play' ? 'page' : undefined}>{site.playLabel}</a>
        {/* Destination will be wired when the Web Portal content is specified. */}
        {site.portalUrl ? <a href={site.portalUrl}>{site.portalLabel}</a> : <span>{site.portalLabel}</span>}
      </nav>
    </header>
  );
}
