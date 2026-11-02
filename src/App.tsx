import { ProjectCard } from './components/ProjectCard';
import { ProjectImage } from './components/ProjectImage';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { PlayPage } from './components/PlayPage';
import { getProjectPath, projects, playProjects, type Project } from './data/projects';
import { useAboutPanel } from './hooks/useAboutPanel';

function HomePage() {
  return (
    <>
      <main id="main-content">
        <h1 className="visually-hidden">Selected work by Nicole Sun</h1>
        <ul className="project-grid" aria-label="Selected projects">
          {projects.map((project, index) => (
            <ProjectCard key={project.id} project={project} priority={index < 3} />
          ))}
        </ul>
      </main>
      <SiteFooter />
    </>
  );
}

function ProjectPage({ project }: { project: Project }) {
  return (
    <main id="main-content" className="project-detail">
      <aside className="project-information">
        <div className="project-heading">
          <h1>{project.title}</h1>
          <p aria-hidden="true">-------------------------------------</p>
        </div>
        <div className="project-credits">
          <p>AT RISD Design Guild</p>
          <p>TEAM Andrew Liu, Annabel Gillespie, Ash Ma, Hannah Jeong, Hyunmin Kim, Jyot Thind, Kay Kim, Li Huang, Minah Kim, Maggie Xian, Nadine Macapagal, Neat Rodanant, Punch Kulphisanrat, &amp; Ryan Yan<br />@ RISD Design Guild</p>
          <p>CLIENT Rhode Island School of Design<br /><span aria-hidden="true">------------------------------------</span></p>
        </div>
        <div className="project-role">
          <p>*information about my role*</p>
          <p aria-hidden="true">------------------------------------</p>
        </div>
        <div className="project-back">
          <a href={project.collection === 'play' ? '/play' : '/'}>← back</a>
          <p aria-hidden="true">------------------------------------</p>
        </div>
      </aside>
      <div className="project-gallery">
        <ProjectImage image={project.thumbnail} priority className="project-hero" />
        <p className="project-description">The 2025 yearbook is a celebration of what we carry with us and the moments we hold close. Each student page is personalized—decorated and curated like a proud, well-loved fridge door. We dedicate this yearbook as a keepsake for the graduating class of 2025. What’s yours?</p>
        <ProjectImage image={null} className="project-secondary" />
      </div>
    </main>
  );
}

export function App() {
  const about = useAboutPanel();
  const pathname = window.location.pathname.replace(/\/$/, '') || '/';
  const project = [...projects, ...playProjects].find((entry) => pathname === getProjectPath(entry));
  document.title = project ? `${project.title} — Nicole Sun` : `Nicole Sun — ${pathname === '/play' ? 'Play' : 'Work'}`;

  return (
    <div className="site-shell" data-about-open={about.isOpen}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <SiteHeader about={about} />
      <div className="site-content">
        {pathname === '/' ? <HomePage /> : pathname === '/play' ? <PlayPage /> : project ? <ProjectPage project={project} /> : (
          <main id="main-content" className="not-found">
            <h1>Page not found</h1>
            <a href="/">← Back to work</a>
          </main>
        )}
      </div>
    </div>
  );
}
