import { useEffect, useLayoutEffect, useState } from 'react';

const clockOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
const newYorkClock = new Intl.DateTimeFormat('en-US', { ...clockOptions, timeZone: 'America/New_York' });
const visitorClock = new Intl.DateTimeFormat('en-US', clockOptions);

export function SiteFooter({ styleDisabled }: { styleDisabled: boolean }) {
  const [brutal, setBrutal] = useState(() => document.documentElement.dataset.style === 'brutal');
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  useLayoutEffect(() => {
    document.documentElement.dataset.style = brutal ? 'brutal' : 'smooth';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151515' : '#ffffff');
  }, [brutal, dark]);

  function toggleStyle() {
    setBrutal(!brutal);
    try {
      localStorage.setItem('portfolio-style', brutal ? 'smooth' : 'brutal');
    } catch { /* Keep the selection for this page when storage is unavailable. */ }
  }

  function toggleTheme() {
    const theme = dark ? 'light' : 'dark';
    setDark(!dark);
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch { /* The toggle still works for this page without storage. */ }
  }

  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    function update() {
      setNow(new Date());
      timer = window.setTimeout(update, 60_000 - Date.now() % 60_000);
    }
    function resume() {
      if (document.hidden) return;
      window.clearTimeout(timer);
      update();
    }
    update();
    document.addEventListener('visibilitychange', resume);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', resume);
    };
  }, []);

  return (
    <footer className="site-footer">
      <p><time dateTime={now.toISOString()} aria-label="New York time">{newYorkClock.format(now)}</time> for me</p>
      <div className="footer-toggles">
        <div className="theme-toggle" role="group" aria-label="Color theme">
          <button type="button" aria-label="Light mode" aria-pressed={!dark} disabled={!dark} onClick={toggleTheme}>Light</button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-label="Dark mode" aria-pressed={dark} disabled={dark} onClick={toggleTheme}>Dark</button>
        </div>
        <div className="theme-toggle" role="group" aria-label="Interface style" aria-disabled={styleDisabled}>
          <button type="button" aria-pressed={brutal} disabled={styleDisabled || brutal} onClick={toggleStyle}>Brutal</button>
          <span aria-hidden="true">/</span>
          <button type="button" aria-pressed={!brutal} disabled={styleDisabled || !brutal} onClick={toggleStyle}>Smooth</button>
        </div>
      </div>
      <p><time dateTime={now.toISOString()} aria-label="Your local time">{visitorClock.format(now)}</time> for you</p>
    </footer>
  );
}
