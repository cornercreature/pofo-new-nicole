export interface ProjectImageData {
  src: string;
  alt: string;
  srcSet?: string;
  objectPosition?: string;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  thumbnail: ProjectImageData | null;
}

export function getProjectPath(project: Project): string {
  return `/work/${project.slug}`;
}

// The nine repeated entries are intentional: they match the Figma homepage.
// A future CMS adapter can return this same shape without changing the cards.
export const projects: Project[] = Array.from({ length: 9 }, (_, index) => ({
  id: `project-${index + 1}`,
  slug: `risd-yearbook-2027-${index + 1}`,
  title: 'RISD YEARBOOK 2027',
  subtitle: 'RISD YEARBOOK 2027',
  thumbnail: null,
}));
