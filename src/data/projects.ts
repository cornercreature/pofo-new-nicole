export const projectTypes = ['Identity', 'Publication', 'Motion', 'Digital', 'Product'] as const;
export type ProjectType = typeof projectTypes[number];
export interface ProjectImageData { src: string; alt: string; srcSet?: string; objectPosition?: string; }
export interface ProjectVideoData { kind: 'video'; src: string; alt: string; objectPosition?: string; }
export type ProjectMediaData = ProjectImageData | ProjectVideoData;
export function isVideoMedia(media: ProjectMediaData): media is ProjectVideoData { return 'kind' in media && media.kind === 'video'; }
export const playCategories = {
  made: { label: 'Things I made', marker: '/images/play-made.svg' },
  liked: { label: 'Things I Like', marker: '/images/play-liked.svg' },
} as const;
export type PlayCategory = keyof typeof playCategories;
export interface GalleryImage {
  image: ProjectImageData | null;
  layout: 'natural' | 'hero' | 'secondary' | 'custom';
  cropAspectRatio?: number;
}
export interface GalleryVideo { src: string; title: string; }
export type ContentBlock =
  | (GalleryImage & { id: string; kind: 'image'; columns?: 1 | 2; secondImage?: GalleryImage })
  | { id: string; kind: 'text'; text: string }
  | (GalleryVideo & { id: string; kind: 'video'; columns?: 1 | 2; secondVideo?: GalleryVideo })
  | { id: string; kind: 'embed'; url: string; title: string };
export interface Project {
  id: string; slug: string; title: string; collection: 'work' | 'play'; category: PlayCategory;
  // Single strings remain supported for existing published content and local drafts.
  type: ProjectType[] | ProjectType | ''; year?: string; client: string; team: string; description?: string; visible: boolean;
  thumbnail: ProjectMediaData | null; hoverImage?: ProjectMediaData | null; blocks: ContentBlock[];
}
export interface SiteContent {
  name: string; expandedName: string; bio: string; email: string;
  socials: { label: string; url: string }[]; ascii: string;
  workLabel: string; playLabel: string; portalLabel: string; portalUrl: string;
  footerLeft: string; footerRight: string;
}
export interface PortfolioContent { version: 1; site: SiteContent; projects: Project[]; }
export function getProjectTypes(project: Pick<Project, 'type'>): ProjectType[] {
  return Array.isArray(project.type) ? project.type : project.type ? [project.type] : [];
}
export function getProjectPath(project: Project): string { return `/${project.collection}/${project.slug}`; }

// Embed known video providers, never arbitrary HTML.
export function getEmbedUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'].includes(url.hostname)) {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1];
      return id && /^[\w-]{11}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
      const match = url.pathname.match(/^\/(?:video\/)?(\d+)(?:\/([a-zA-Z0-9]+))?\/?$/);
      if (!match) return null;
      const hash = match[2] || url.searchParams.get('h');
      return `https://player.vimeo.com/video/${match[1]}${hash ? `?h=${encodeURIComponent(hash)}` : ''}`;
    }
  } catch { /* The editor explains invalid URLs. */ }
  return null;
}
