import { getProjectPath, type Project } from '../data/projects';
import { ProjectImage } from './ProjectImage';

export function ProjectCard({ project, priority }: { project: Project; priority: boolean }) {
  return (
    <li className="project-card">
      <a className="project-link" href={getProjectPath(project)}>
        <ProjectImage image={project.thumbnail} priority={priority} />
        <div className="project-caption">
          <h2>{project.title}</h2>
          <p>{project.subtitle}</p>
        </div>
      </a>
    </li>
  );
}
