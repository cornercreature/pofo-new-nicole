import { playCategories, type PlayCategory, type Project } from '../data/projects';
import { PlayCategoryMarker } from './PlayCategoryMarker';
import { ProjectCard } from './ProjectCard';
import { SiteFooter } from './SiteFooter';

export function PlayPage({ projects }: { projects: Project[] }) {
  return (
    <>
      <main id="main-content" className="play-page">
        <h1 className="visually-hidden">Play — things I made and things I like</h1>
        <ul className="play-legend" aria-label="Project categories">
          {(Object.keys(playCategories) as PlayCategory[]).map((category) => (
            <li key={category}>
              <span>{playCategories[category].label}</span>
              <PlayCategoryMarker category={category} decorative />
            </li>
          ))}
        </ul>
        <ul className="play-grid" aria-label="Play projects">
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} priority={index < 5} />
          ))}
        </ul>
        {!projects.length && <p className="empty-projects">No projects in this category yet.</p>}
      </main>
      <SiteFooter />
    </>
  );
}
