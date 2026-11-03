import { useEffect, useRef, type VideoHTMLAttributes } from 'react';

export function AutoplayVideo({ active = true, ...props }: VideoHTMLAttributes<HTMLVideoElement> & { active?: boolean }) {
  const clip = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = clip.current;
    if (!video) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const update = () => {
      if (active && visible && !document.hidden && !motion.matches) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(video);
    update();
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      video.pause();
    };
  }, [props.src, active]);
  return <video {...props} ref={clip} muted loop playsInline />;
}
