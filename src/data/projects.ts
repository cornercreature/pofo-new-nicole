export const projectTypes = ['Identity', 'Publication', 'Motion', 'Digital', 'Product'] as const;
export type ProjectType = typeof projectTypes[number];
export interface ProjectImageData { src: string; alt: string; srcSet?: string; objectPosition?: string; }
export interface ProjectVideoData { kind: 'video'; src: string; alt: string; objectPosition?: string; }
export type ProjectMediaData = ProjectImageData | ProjectVideoData;
export function isVideoMedia(media: ProjectMediaData): media is ProjectVideoData { return 'kind' in media && media.kind === 'video'; }
export interface GalleryImage {
  image: ProjectImageData | null;
  layout: 'natural' | 'hero' | 'secondary' | 'custom';
  cropAspectRatio?: number;
}
export interface GalleryVideo { src: string; title: string; }
export type ContentBlock =
  | (GalleryImage & { id: string; kind: 'image'; columns?: 1 | 2; secondImage?: GalleryImage })
  | { id: string; kind: 'text'; sectionHeader?: string; heading?: string; text: string }
  | (GalleryVideo & { id: string; kind: 'video'; columns?: 1 | 2; secondVideo?: GalleryVideo })
  | { id: string; kind: 'embed'; url: string; title: string };
export interface Project {
  id: string; slug: string; title: string; collection: 'work' | 'play';
  // Single strings remain supported for existing published content and local drafts.
  type: ProjectType[] | ProjectType | ''; year?: string; client: string; team: string; description?: string; visible: boolean;
  thumbnail: ProjectMediaData | null; hoverImage?: ProjectMediaData | null; blocks: ContentBlock[];
}
export interface SiteContent {
  name: string; expandedName: string; bio: string; email: string;
  socials: { label: string; url: string }[];
  workLabel: string; playLabel: string;
  footerLeft: string; footerRight: string;
}
export interface PortfolioContent { version: 1; site: SiteContent; projects: Project[]; }
export function getProjectTypes(project: Pick<Project, 'type'>): ProjectType[] {
  return Array.isArray(project.type) ? project.type : project.type ? [project.type] : [];
}
export function getProjectPath(project: Project): string { return project.collection === 'play' ? '/play' : `/work/${project.slug}`; }
