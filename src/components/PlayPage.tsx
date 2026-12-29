import { useSyncExternalStore } from 'react';
import { resolveEmbed } from '../data/embed.js';
import type { Project } from '../data/projects';
import { GalleryBlock } from './GalleryBlock';
import { ProjectImage } from './ProjectImage';

const mobileLayout = window.matchMedia('(max-width: 43.6875rem)');
function subscribeToLayout(notify: () => void) {
  mobileLayout.addEventListener('change', notify);
  return () => mobileLayout.removeEventListener('change', notify);
}

function PlayGallery({ project, priority }: { project: Project; priority: boolean }) {
  const description = project.description?.trim() || project.blocks
    .filter(block => block.kind === 'text')
    .find(block => block.text.trim())?.text.trim();
  const media = project.blocks.filter(block => {
    switch (block.kind) {
      case 'image': return true;
      case 'video': return block.src || (block.columns === 2 && block.secondVideo?.src);
      case 'embed': return resolveEmbed(block.url);
      case 'text': return false;
    }
  });
  const hasUploadedMedia = media.some(block => block.kind !== 'image' || block.image || (block.columns === 2 && block.secondImage?.image));
  return (
    <li id={project.slug} className="project-card project-card--play">
      <div className="project-caption">
        <h2 className="project-name">{project.title}</h2>
        {description && <p className="play-description">{description}</p>}
      </div>
      {(hasUploadedMedia || project.thumbnail) && <div className="play-gallery">
        {hasUploadedMedia ? media.map((block, index) => (
          <GalleryBlock key={block.id} block={block} title={project.title} priority={priority && index === 0} />
        )) : <ProjectImage className="play-thumbnail" image={project.thumbnail} priority={priority} />}
      </div>}
    </li>
  );
}

export function PlayPage({ projects }: { projects: Project[] }) {
  const mobile = useSyncExternalStore(subscribeToLayout, () => mobileLayout.matches);
  return (
    <main id="main-content" className="play-page">
      <h1 className="visually-hidden">Play</h1>
      {!projects.length ? <p className="empty-projects">No projects in this category yet.</p> : mobile ? (
        <ul className="play-grid" aria-label="Play projects">
          {projects.map((project, index) => <PlayGallery key={project.id} project={project} priority={index < 2} />)}
        </ul>
      ) : (
        <div className="play-grid">
          {[0, 1].map(column => (
            <ul key={column} className="play-column" tabIndex={projects.length > column ? 0 : undefined} aria-label={`Play projects, column ${column + 1}`}>
              {projects.filter((_, index) => index % 2 === column).map((project, index) => (
                <PlayGallery key={project.id} project={project} priority={index === 0} />
              ))}
            </ul>
          ))}
        </div>
      )}
    </main>
  );
}
