import { sitePathname, siteUrl } from './data/paths';
import { useEffect } from 'react';
import { ProjectIndex } from './components/ProjectIndex';
import { ProjectCard } from './components/ProjectCard';
import { GalleryBlock } from './components/GalleryBlock';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { PlayPage } from './components/PlayPage';
import { getProjectTypes, type Project } from './data/projects';
import { isDraftPreview, portfolioHref, useContent } from './data/ContentContext';
import { useAboutPanel } from './hooks/useAboutPanel';

function HomePage({ projects }: { projects: Project[] }) {
  return <>
    <main id="main-content">
      <h1 className="visually-hidden">Selected work by {useContent().site.name}</h1>
      <ul className="project-grid" aria-label="Selected projects">
        {projects.map((project, index) => <ProjectCard key={project.id} project={project} priority={index < 3} />)}
      </ul>
      {!projects.length && <p className="empty-projects">No projects in this category yet.</p>}
    </main>
  </>;
}

function ProjectPage({ project }: { project: Project }) {
  const types = getProjectTypes(project);
  return <main id="main-content" className="project-detail">
    <aside className="project-information">
      <div className="project-heading"><h1>{project.title}</h1></div>
      <div className="project-credits">
        {project.client && <p> CLIENT <br></br> {project.client}</p>}
        {project.team && <p> WITH <br></br> {project.team}</p>}
        {types.length > 0 && <p> CATEGORY <br></br> {types.join(', ')}</p>}
        {project.year?.trim() && <p> YEAR <br></br> {project.year}</p>}
      </div>
      {project.description?.trim() && <p className="project-summary">{project.description}</p>}
      <div className="project-back"><a href={portfolioHref('/')}>← back</a></div>
    </aside>
    <div className="project-gallery" role="region" aria-label="Project gallery" tabIndex={0}>
      {project.blocks.map((block, index) => (
        <GalleryBlock key={block.id} block={block} title={project.title} priority={index === 0} />
      ))}
      <ProjectIndex />
    </div>
  </main>;
}

export function App() {
  const about = useAboutPanel();
  const content = useContent();
  const pathname = sitePathname();
  const project = content.projects.find((entry) => pathname === `/${entry.collection}/${entry.slug}`);
  const legacyPlayUrl = project?.collection === 'play';
  useEffect(() => {
    if (legacyPlayUrl) window.location.replace(siteUrl('/play') + window.location.search + window.location.hash);
  }, [legacyPlayUrl]);
  if (legacyPlayUrl) return null;
  const type = new URLSearchParams(location.search).get('type');
  const entries = content.projects.filter((entry) => (isDraftPreview || entry.visible) && (!type || getProjectTypes(entry).some((entryType) => entryType === type)));
  document.title = project ? `${project.title} — ${content.site.name}` : `${content.site.name} — ${pathname === '/play' ? content.site.playLabel : content.site.workLabel}`;
  return <div className="site-shell" data-about-open={about.isOpen}>
    <a className="skip-link" href="#main-content">Skip to content</a>
    <SiteHeader about={about} />
    <div className="site-content">
      {pathname === '/' ? <HomePage projects={entries.filter((entry) => entry.collection === 'work')} /> : pathname === '/play' ? <PlayPage projects={entries.filter((entry) => entry.collection === 'play')} /> : project ? <ProjectPage project={project} /> : (
        <main id="main-content" className="not-found"><h1>Page not found</h1><a href={portfolioHref('/')}>← Back to work</a></main>
      )}
      <SiteFooter styleDisabled={Boolean(project)} />
    </div>
  </div>;
}
