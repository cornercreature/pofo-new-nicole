import { siteUrl } from '../data/paths';
import { resolveEmbed } from '../data/embed.js';
import type { ContentBlock } from '../data/projects';
import { AutoplayVideo } from './AutoplayVideo';
import { ProjectImage } from './ProjectImage';

export function GalleryBlock({ block, title, priority }: { block: ContentBlock; title: string; priority: boolean }) {
  switch (block.kind) {
    case 'image': {
      const first = <ProjectImage image={block.image} priority={priority} className={`project-${block.layout}`} aspectRatio={block.layout === 'custom' ? block.cropAspectRatio : undefined} />;
      if (block.columns !== 2) return first;
      const second = block.secondImage;
      return <div className="project-image-row">
        {first}
        <ProjectImage image={second?.image ?? null} priority={priority} className={`project-${second?.layout ?? 'natural'}`} aspectRatio={second?.layout === 'custom' ? second.cropAspectRatio : undefined} />
      </div>;
    }
    case 'text': return block.text ? <p className="project-description">{block.text}</p> : null;
    case 'video': {
      const first = block.src ? <AutoplayVideo className="project-video" src={siteUrl(block.src)} aria-label={block.title || title} controls preload="metadata" /> : null;
      if (block.columns !== 2) return first;
      const second = block.secondVideo;
      return <div className="project-video-row">
        {first ?? <div className="project-video-placeholder" aria-hidden="true" />}
        {second?.src ? <AutoplayVideo className="project-video" src={siteUrl(second.src)} aria-label={second.title || title} controls preload="metadata" /> : <div className="project-video-placeholder" aria-hidden="true" />}
      </div>;
    }
    case 'embed': {
      const embed = resolveEmbed(block.url);
      if (!embed) return null;
      const website = embed.kind === 'website';
      const frame = <iframe className="project-embed" src={embed.src} title={block.title || title} loading="lazy"
        sandbox={website ? 'allow-scripts allow-same-origin allow-forms' : undefined}
        allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
      if (!website) return frame;
      return <div className="website-embed">
        {frame}
        <a href={embed.src} target="_blank" rel="noopener noreferrer">Open website ↗</a>
      </div>;
    }
  }
}
