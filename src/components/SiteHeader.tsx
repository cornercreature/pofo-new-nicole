import { AboutPanel } from './AboutPanel';
import type { AboutPanelController } from '../hooks/useAboutPanel';

export function SiteHeader({ about }: { about: AboutPanelController }) {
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
        >Nicole Sun</button>
        <AboutPanel isOpen={about.isOpen} />
      </div>
      <nav className="site-nav" aria-label="Main navigation">
        <a href="/" aria-current={window.location.pathname === '/' ? 'page' : undefined}>Work</a>
        {/* Destinations will be wired when the Play / Web Portal content is specified. */}
        <span>Play</span>
        <span>Web Portal</span>
      </nav>
    </header>
  );
}
