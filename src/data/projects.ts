export interface ProjectImageData {
  src: string;
  alt: string;
  srcSet?: string;
  objectPosition?: string;
}

interface ProjectBase {
  id: string;
  slug: string;
  title: string;
  thumbnail: ProjectImageData | null;
}

export const playCategories = {
  made: { label: 'Things I made', marker: '/images/play-made.svg' },
  liked: { label: 'Things I Like', marker: '/images/play-liked.svg' },
} as const;

export type PlayCategory = keyof typeof playCategories;

export type Project = ProjectBase & (
  | { collection: 'work'; subtitle: string }
  | { collection: 'play'; category: PlayCategory }
);

export function getProjectPath(project: Project): string {
  return `/${project.collection}/${project.slug}`;
}

// The nine repeated entries are intentional: they match the Figma homepage.
// A future CMS adapter can return this same shape without changing the cards.
export const projects: Project[] = Array.from({ length: 9 }, (_, index) => ({
  collection: 'work',
  id: `project-${index + 1}`,
  slug: `risd-yearbook-2027-${index + 1}`,
  title: 'RISD YEARBOOK 2027',
  subtitle: 'RISD YEARBOOK 2027',
  thumbnail: null,
}));

// Placeholder entries mirror the Play frame. The CMS will supply their content
// and assign each entry either the "made" or "liked" category.
export const playProjects: Project[] = Array.from({ length: 25 }, (_, index) => ({
  collection: 'play',
  id: `play-${index + 1}`,
  slug: `play-${index + 1}`,
  title: 'RISD YEARBOOK 2027',
  category: 'made',
  thumbnail: null,
}));
