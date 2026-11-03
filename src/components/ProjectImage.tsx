import { useEffect, useRef } from 'react';
import { isVideoMedia, type ProjectMediaData } from '../data/projects';

interface ProjectImageProps {
  image: ProjectMediaData | null;
  priority?: boolean;
  className?: string;
  aspectRatio?: number;
}

export function ProjectImage({ image, priority = false, className = '', aspectRatio }: ProjectImageProps) {
  const clip = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = clip.current;
    if (!video) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    const update = () => {
      if (visible && !document.hidden && !motion.matches) void video.play().catch(() => {});
      else video.pause();
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    observer.observe(video);
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
      video.pause();
    };
  }, [image?.src]);
  return (
    <div className={`project-image ${className}`} style={aspectRatio ? { aspectRatio } : undefined}>
      {image && (isVideoMedia(image) ? <video ref={clip} src={image.src} aria-label={image.alt || 'Project video preview'} muted loop playsInline preload="metadata" style={{ objectPosition: image.objectPosition }} /> : (
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes="(max-width: 43.6875rem) calc(100vw - 2.5rem), (max-width: 68.6875rem) calc((100vw - 7.5rem) / 2), calc((100vw - 12.5rem) / 3)"
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectPosition: image.objectPosition }}
        />
      ))}
    </div>
  );
}
