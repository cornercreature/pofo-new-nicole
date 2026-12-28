import { useEffect, useState } from 'react';

const clockOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
const newYorkClock = new Intl.DateTimeFormat('en-US', { ...clockOptions, timeZone: 'America/New_York' });
const visitorClock = new Intl.DateTimeFormat('en-US', clockOptions);

export function SiteFooter() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');

  function toggleTheme() {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#ffffff' : '#151515');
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
      <div className="theme-toggle" role="group" aria-label="Color theme">
        <button type="button" aria-label="Light mode" aria-pressed={!dark} disabled={!dark} onClick={toggleTheme}>Light</button>
        <span aria-hidden="true">/</span>
        <button type="button" aria-label="Dark mode" aria-pressed={dark} disabled={dark} onClick={toggleTheme}>Dark</button>
      </div>
      <p><time dateTime={now.toISOString()} aria-label="Your local time">{visitorClock.format(now)}</time> for you</p>
    </footer>
  );
}
