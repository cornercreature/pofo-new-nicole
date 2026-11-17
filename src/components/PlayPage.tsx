import { type Project } from '../data/projects';
import { ProjectCard } from './ProjectCard';

export function PlayPage({ projects }: { projects: Project[] }) {
  return (
    <>
      <main id="main-content" className="play-page">
        <h1 className="visually-hidden">Play</h1>
        <ul className="play-grid" aria-label="Play projects">
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} priority={index < 5} />
          ))}
        </ul>
        {!projects.length && <p className="empty-projects">No projects in this category yet.</p>}
      </main>
    </>
  );
}
