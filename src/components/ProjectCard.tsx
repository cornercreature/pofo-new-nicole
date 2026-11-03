import { useState } from 'react';
import { getProjectPath, getProjectTypes, type Project } from '../data/projects';
import { ProjectImage } from './ProjectImage';
import { PlayCategoryMarker } from './PlayCategoryMarker';
import { portfolioHref } from '../data/ContentContext';

export function ProjectCard({ project, priority }: { project: Project; priority: boolean }) {
  const types = getProjectTypes(project);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  return (
    <li className={`project-card${project.collection === 'play' ? ' project-card--play' : ''}`}>
      <a className="project-link" href={portfolioHref(getProjectPath(project))}
        onPointerEnter={(event) => setHovered(event.pointerType !== 'touch' && matchMedia('(hover: hover) and (pointer: fine)').matches)}
        onPointerLeave={() => setHovered(false)}
        onPointerDown={() => setFocused(false)}
        onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setFocused(false)}>
        <ProjectImage image={project.thumbnail} hoverImage={project.collection === 'work' ? project.hoverImage : undefined} hoverActive={hovered || focused} priority={priority} />
        <div className="project-caption">
          <h2 className="project-name">{project.title}</h2>
          {project.collection === 'play'
            ? <PlayCategoryMarker category={project.category} />
            : types.length > 0 && <p>{types.join(', ')}</p>}
        </div>
      </a>
    </li>
  );
}
