import { useId } from 'react';
import { isDraftPreview, portfolioHref, useContent } from '../data/ContentContext';
import { getProjectPath } from '../data/projects';

function startYear(year?: string) {
  return Number(year?.match(/\b\d{4}\b/)?.[0] ?? 0);
}

export function ProjectIndex({ className }: { className?: string }) {
  const headingId = useId();
  const { projects } = useContent();
  const index = projects.filter(project => project.visible || isDraftPreview)
    .sort((a, b) => startYear(b.year) - startYear(a.year));
  return <section className={className ? `project-index ${className}` : 'project-index'} aria-labelledby={headingId}>
    <h2 id={headingId}>INDEX</h2>
    <ul>{index.map(project => {
      const href = portfolioHref(getProjectPath(project));
      return <li key={project.id}>
        <a href={project.collection === 'play' ? href + '#' + encodeURIComponent(project.slug) : href}>
          <span>{project.title}</span>
          <span className="index-year">{project.year?.trim() || 'Undated'}</span>
        </a>
      </li>;
    })}</ul>
  </section>;
}
