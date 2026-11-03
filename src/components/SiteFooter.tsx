import { useEffect, useState } from 'react';

const clockOptions: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', hour12: true };
const newYorkClock = new Intl.DateTimeFormat('en-US', { ...clockOptions, timeZone: 'America/New_York' });
const visitorClock = new Intl.DateTimeFormat('en-US', clockOptions);

export function SiteFooter() {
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
      <p><time dateTime={now.toISOString()} aria-label="Your local time">{visitorClock.format(now)}</time> for you</p>
    </footer>
  );
}
