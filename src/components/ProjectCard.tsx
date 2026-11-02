import { getProjectPath, type Project } from '../data/projects';
import { ProjectImage } from './ProjectImage';
import { PlayCategoryMarker } from './PlayCategoryMarker';
import { portfolioHref } from '../data/ContentContext';

export function ProjectCard({ project, priority }: { project: Project; priority: boolean }) {
  return (
    <li className={`project-card${project.collection === 'play' ? ' project-card--play' : ''}`}>
      <a className="project-link" href={portfolioHref(getProjectPath(project))}>
        <ProjectImage image={project.thumbnail} priority={priority} />
        <div className="project-caption">
          <h2 className="project-name">{project.title}</h2>
          {project.collection === 'play'
            ? <PlayCategoryMarker category={project.category} />
            : project.type && <p>{project.type}</p>}
        </div>
      </a>
    </li>
  );
}
