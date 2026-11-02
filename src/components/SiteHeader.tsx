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
        >
          {about.isOpen
          ? 'Nicole Sun is a designer/digital maker'
          : 'Nicole Sun'}
        </button>
        <AboutPanel isOpen={about.isOpen} />
      </div>
      <nav className="site-nav" aria-label="Main navigation">
        <a href="/" aria-current={window.location.pathname === '/' ? 'page' : undefined}>Work</a>
        <a href="/play" aria-current={window.location.pathname.replace(/\/$/, '') === '/play' ? 'page' : undefined}>Play</a>
        {/* Destination will be wired when the Web Portal content is specified. */}
        <span>Web Portal</span>
      </nav>
    </header>
  );
}
