import { ProjectCard } from './components/ProjectCard';
import { ProjectImage } from './components/ProjectImage';
import { AutoplayVideo } from './components/AutoplayVideo';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { PlayPage } from './components/PlayPage';
import { getEmbedUrl, getProjectPath, getProjectTypes, type Project } from './data/projects';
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
      <div className="project-back"><a href={portfolioHref(project.collection === 'play' ? '/play' : '/')}>← back</a></div>
    </aside>
    <div className="project-gallery" role="region" aria-label="Project gallery" tabIndex={0}>
      {project.blocks.map((block, index) => {
        switch (block.kind) {
          case 'image': {
            const first = <ProjectImage key={block.id} image={block.image} priority={index === 0} className={`project-${block.layout}`} aspectRatio={block.layout === 'custom' ? block.cropAspectRatio : undefined} />;
            if (block.columns !== 2) return first;
            const second = block.secondImage;
            return <div key={block.id} className="project-image-row">
              {first}
              <ProjectImage image={second?.image ?? null} priority={index === 0} className={`project-${second?.layout ?? 'natural'}`} aspectRatio={second?.layout === 'custom' ? second.cropAspectRatio : undefined} />
            </div>;
          }
          case 'text': return block.text ? <p key={block.id} className="project-description">{block.text}</p> : null;
          case 'video': {
            const first = block.src ? <AutoplayVideo key={block.id} className="project-video" src={block.src} aria-label={block.title || project.title} controls preload="metadata" /> : null;
            if (block.columns !== 2) return first;
            const second = block.secondVideo;
            return <div key={block.id} className="project-video-row">
              {first ?? <div className="project-video-placeholder" aria-hidden="true" />}
              {second?.src ? <AutoplayVideo className="project-video" src={second.src} aria-label={second.title || project.title} controls preload="metadata" /> : <div className="project-video-placeholder" aria-hidden="true" />}
            </div>;
          }
          case 'embed': {
            const src = getEmbedUrl(block.url);
            return src ? <iframe key={block.id} className="project-embed" src={src} title={block.title || project.title} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /> : null;
          }
        }
      })}
    </div>
  </main>;
}

export function App() {
  const about = useAboutPanel();
  const content = useContent();
  const pathname = window.location.pathname.replace(/\/$/, '') || '/';
  const project = content.projects.find((entry) => pathname === getProjectPath(entry));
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
      <SiteFooter />
    </div>
  </div>;
}
