import { sitePathname } from '../data/paths';
import { useContent, portfolioHref } from '../data/ContentContext';
import { projectTypes } from '../data/projects';

import { ProjectIndex } from './ProjectIndex';

export function AboutPanel({ isOpen }: { isOpen: boolean }) {
  const { site } = useContent();
  const collectionPath = sitePathname().startsWith('/play') ? '/play' : '/';
  const currentType = new URLSearchParams(location.search).get('type');
  return <aside id="about-panel" className="about-panel" aria-label={`About ${site.name}`} aria-hidden={!isOpen} inert={!isOpen}>
    <div className="about-section about-bio">
      {site.bio && <p>{site.bio}</p>}
      {(site.email || site.socials.length > 0) && <p>
        {site.email && <>Find me at <a href={`mailto:${site.email}`}>{site.email}</a>{site.socials.length ? ', or on ' : '.'}</>}
        {site.socials.map((social, index) => <span key={index}>{index > 0 ? ', ' : ''}{social.url ? <a href={social.url} target="_blank" rel="noreferrer">{social.label}</a> : social.label}</span>)}{site.socials.length > 0 && '.'}
      </p>}
    </div>
    <section className="about-section about-filters" aria-labelledby="about-filter-heading">
      <h2 id="about-filter-heading">FILTER</h2>
      <ul>{projectTypes.map((type) => <li key={type}><a href={portfolioHref(`${collectionPath}${currentType === type ? '' : `?type=${encodeURIComponent(type)}`}`)} aria-current={currentType === type ? 'true' : undefined}>{type}</a></li>)}</ul>
      {currentType && <a className="filter-clear" href={portfolioHref(collectionPath)}>Show all</a>}
    </section>
    <ProjectIndex className="about-section" />
  </aside>;
}
