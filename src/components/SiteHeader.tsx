export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="site-name" href="/">Nicole Sun</a>
      <nav className="site-nav" aria-label="Main navigation">
        <a href="/" aria-current={window.location.pathname === '/' ? 'page' : undefined}>Work</a>
        {/* Destinations will be wired when the Play / Web Portal content is specified. */}
        <span>Play</span>
        <span>Web Portal</span>
      </nav>
    </header>
  );
}
