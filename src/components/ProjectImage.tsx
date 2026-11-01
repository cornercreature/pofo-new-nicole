import type { ProjectImageData } from '../data/projects';

interface ProjectImageProps {
  image: ProjectImageData | null;
  priority?: boolean;
  className?: string;
}

export function ProjectImage({ image, priority = false, className = '' }: ProjectImageProps) {
  return (
    <div className={`project-image ${className}`}>
      {image && (
        <img
          src={image.src}
          srcSet={image.srcSet}
          sizes="(max-width: 43.6875rem) calc(100vw - 2.5rem), (max-width: 68.6875rem) calc((100vw - 7.5rem) / 2), calc((100vw - 12.5rem) / 3)"
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          style={{ objectPosition: image.objectPosition }}
        />
      )}
    </div>
  );
}
