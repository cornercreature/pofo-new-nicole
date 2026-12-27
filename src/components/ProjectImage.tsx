import { siteUrl, mediaSrcSet } from '../data/paths';
import { useState } from 'react';
import { AutoplayVideo } from './AutoplayVideo';
import { isVideoMedia, type ProjectMediaData } from '../data/projects';

interface ProjectImageProps {
  image: ProjectMediaData | null;
  priority?: boolean;
  className?: string;
  aspectRatio?: number;
  hoverImage?: ProjectMediaData | null;
  hoverActive?: boolean;
}

export function ProjectImage({ image, priority = false, className = '', aspectRatio, hoverImage, hoverActive = false }: ProjectImageProps) {
  const [loadedHoverSrc, setLoadedHoverSrc] = useState<string | null>(null);
  const hoverReady = !!hoverImage && loadedHoverSrc === hoverImage.src;
  const hoverClass = `project-hover-image${hoverReady ? ' is-ready' : ''}`;
  return (
    <div className={`project-image ${className}`} style={aspectRatio ? { aspectRatio } : undefined}>
      {image && (isVideoMedia(image) ? <AutoplayVideo active={!hoverActive || !hoverReady} src={siteUrl(image.src)} aria-label={image.alt || 'Project video preview'} muted loop playsInline preload="metadata" style={{ objectPosition: image.objectPosition }} /> : (
        <img
          src={siteUrl(image.src)}
          srcSet={mediaSrcSet(image.srcSet)}
          sizes="(max-width: 43.6875rem) calc(100vw - 2.5rem), (max-width: 68.6875rem) calc((100vw - 7.5rem) / 2), calc((100vw - 12.5rem) / 3)"
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectPosition: image.objectPosition }}
        />
      ))}
      {hoverImage && (isVideoMedia(hoverImage) ? <AutoplayVideo
        active={hoverActive}
        className={hoverClass}
        src={siteUrl(hoverImage.src)} aria-hidden="true" preload="metadata"
        style={{ objectPosition: hoverImage.objectPosition }}
        onLoadedData={() => setLoadedHoverSrc(hoverImage.src)}
        onError={() => setLoadedHoverSrc(null)}
      /> : <img
        className={hoverClass}
        src={siteUrl(hoverImage.src)}
        srcSet={mediaSrcSet(hoverImage.srcSet)}
        sizes="(max-width: 43.6875rem) calc(100vw - 2.5rem), (max-width: 68.6875rem) calc((100vw - 7.5rem) / 2), calc((100vw - 12.5rem) / 3)"
        alt="" aria-hidden="true"
        loading={priority ? 'eager' : 'lazy'} decoding="async"
        style={{ objectPosition: hoverImage.objectPosition }}
        onLoad={() => setLoadedHoverSrc(hoverImage.src)}
        onError={() => setLoadedHoverSrc(null)}
      />)}
    </div>
  );
}
