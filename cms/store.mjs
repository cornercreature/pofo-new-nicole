import { mkdir, readFile, writeFile, rename, copyFile, readdir, unlink, stat } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { randomUUID, createHash } from 'node:crypto';

export class CmsError extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
const types = ['Identity', 'Publication', 'Motion', 'Digital', 'Product'];
const mediaPattern = /^\/media\/([a-f0-9-]{36}-[a-zA-Z0-9._-]+)$/;
const assert = (condition, message) => { if (!condition) throw new CmsError(message); };
const string = (value, name, max = 20000) => { assert(typeof value === 'string' && value.length <= max, `${name} must be text (maximum ${max} characters).`); return value; };
function httpUrl(value, name) {
  string(value, name, 2048);
  if (!value) return value;
  try { const url = new URL(value); assert(['http:', 'https:'].includes(url.protocol), `${name} must start with https:// or http://.`); }
  catch { throw new CmsError(`${name} must be a complete http(s) URL.`); }
  return value;
}
function source(value) { string(value, 'Media path', 300); assert(mediaPattern.test(value), 'Choose an uploaded media file.'); return value; }
function image(value, allowVideo = false) {
  if (value === null) return null;
  assert(value && typeof value === 'object', 'Invalid image.');
  const src = source(value.src);
  const isVideo = allowVideo && value.kind === 'video';
  assert((isVideo ? /\.(mp4|webm)$/i : /\.(png|jpe?g|gif|webp|avif)$/i).test(src), isVideo ? 'Choose an MP4 or WebM video.' : 'Choose an image file.');
  const objectPosition = value.objectPosition || '50% 50%';
  assert(/^\d{1,3}% \d{1,3}%$/.test(objectPosition) && objectPosition.split(' ').every((part) => parseInt(part) <= 100), 'Image position must be between 0 and 100%.');
  return { ...(isVideo ? { kind: 'video' } : {}), src, alt: string(value.alt, isVideo ? 'Video description' : 'Image description', 2000), objectPosition };
}
function galleryImage(value) {
  assert(value && typeof value === 'object', 'Invalid gallery image.');
  assert(['natural', 'hero', 'secondary', 'custom'].includes(value.layout), 'Invalid image layout.');
  const ratio = value.cropAspectRatio;
  assert(ratio === undefined || typeof ratio === 'number' && Number.isFinite(ratio) && ratio >= 0.125 && ratio <= 8, 'Crop proportions must be between 1:8 and 8:1.');
  assert(value.layout !== 'custom' || ratio !== undefined, 'Choose a height for the custom crop.');
  return { image: image(value.image), layout: value.layout, ...(value.layout === 'custom' ? { cropAspectRatio: ratio } : {}) };
}
function galleryVideo(value) {
  assert(value && typeof value === 'object', 'Invalid gallery video.');
  const src = value.src ? source(value.src) : '';
  assert(!src || /\.(mp4|webm)$/i.test(src), 'Choose an MP4 or WebM video.');
  return { src, title: string(value.title, 'Video title', 500) };
}
function block(value) {
  assert(value && typeof value === 'object', 'Invalid content block.');
  const id = string(value.id, 'Block ID', 100);
  switch (value.kind) {
    case 'image': {
      assert(value.columns === undefined || value.columns === 1 || value.columns === 2, 'Choose 1 or 2 images per row.');
      assert(value.columns !== 2 || value.secondImage !== undefined, 'Add a second image slot for this row.');
      return { id, kind: 'image', ...galleryImage(value), ...(value.columns !== undefined ? { columns: value.columns } : {}), ...(value.secondImage !== undefined ? { secondImage: galleryImage(value.secondImage) } : {}) };
    }
    case 'text': return { id, kind: 'text', text: string(value.text, 'Text block') };
    case 'video': {
      assert(value.columns === undefined || value.columns === 1 || value.columns === 2, 'Choose 1 or 2 videos per row.');
      assert(value.columns !== 2 || value.secondVideo !== undefined, 'Add a second video slot for this row.');
      return { id, kind: 'video', ...galleryVideo(value), ...(value.columns !== undefined ? { columns: value.columns } : {}), ...(value.secondVideo !== undefined ? { secondVideo: galleryVideo(value.secondVideo) } : {}) };
    }
    case 'embed': {
      const url = httpUrl(value.url, 'Embed URL');
      if (url) {
        const parsed = new URL(url);
        assert(parsed.protocol === 'https:' && ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be', 'www.youtube-nocookie.com', 'vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(parsed.hostname), 'Use a YouTube or Vimeo link.');
        const valid = parsed.hostname.includes('vimeo') ? /^\/(?:video\/)?\d+(?:\/[a-zA-Z0-9]+)?\/?$/.test(parsed.pathname) : /^[\w-]{11}$/.test(parsed.hostname === 'youtu.be' ? parsed.pathname.slice(1) : parsed.searchParams.get('v') || parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] || '');
        assert(valid, 'Use a link to a specific YouTube or Vimeo video.');
      }
      return { id, kind: 'embed', url, title: string(value.title, 'Embed title', 500) };
    }
    default: throw new CmsError('Unknown block type.');
  }
}
export function validateContent(value) {
  assert(value && value.version === 1 && value.site && Array.isArray(value.projects), 'Invalid content document.');
  const site = {};
  for (const key of ['name', 'expandedName', 'bio', 'email', 'ascii', 'workLabel', 'playLabel', 'portalLabel', 'footerLeft', 'footerRight']) site[key] = string(value.site[key], key);
  assert(site.name.trim(), 'Site name is required.');
  assert(!site.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(site.email), 'Enter a valid email address.');
  site.portalUrl = httpUrl(value.site.portalUrl, 'Web Portal URL');
  assert(Array.isArray(value.site.socials) && value.site.socials.length <= 30, 'Too many social links.');
  site.socials = value.site.socials.map((item) => ({ label: string(item.label, 'Social label', 200), url: httpUrl(item.url, 'Social URL') }));
  assert(value.projects.length <= 1000, 'Maximum 1,000 projects.');
  const ids = new Set(), paths = new Set();
  const projects = value.projects.map((entry) => {
    assert(entry && typeof entry === 'object', 'Invalid project.');
    const project = {};
    for (const key of ['id', 'slug', 'title', 'client', 'team']) project[key] = string(entry[key], key);
    project.year = string(entry.year === undefined ? '' : entry.year, 'Year', 100);
    project.description = string(entry.description === undefined ? '' : entry.description, 'Project description');
    assert(project.id && !ids.has(project.id), 'Project IDs must be unique.'); ids.add(project.id);
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(project.slug) && project.slug.length < 150, 'URL slug must use lowercase letters, numbers, and hyphens.');
    assert(project.title.trim(), 'Project Name is required.');
    assert(['work', 'play'].includes(entry.collection), 'Choose Work or Play.');
    assert(['made', 'liked'].includes(entry.category), 'Choose a Play category.');
    const selectedTypes = Array.isArray(entry.type) ? entry.type : entry.type === '' ? [] : [entry.type];
    assert(selectedTypes.every((type) => types.includes(type)), 'Choose valid project Types.');
    project.type = [...new Set(selectedTypes)];
    assert(typeof entry.visible === 'boolean', 'Invalid publication setting.');
    Object.assign(project, { collection: entry.collection, category: entry.category, visible: entry.visible });
    const path = `${project.collection}/${project.slug}`;
    assert(!paths.has(path), `Duplicate project URL: ${path}`); paths.add(path);
    project.thumbnail = image(entry.thumbnail, true);
    project.hoverImage = entry.collection === 'work' ? image(entry.hoverImage ?? null, true) : null;
    assert(Array.isArray(entry.blocks) && entry.blocks.length <= 200, 'Maximum 200 blocks per project.');
    project.blocks = entry.blocks.map(block);
    assert(new Set(project.blocks.map((item) => item.id)).size === project.blocks.length, 'Block IDs must be unique within a project.');
    return project;
  });
  return { version: 1, site, projects };
}

export function referencedMedia(content) {
  const paths = new Set();
  for (const project of content.projects) {
    if (project.thumbnail) paths.add(project.thumbnail.src);
    if (project.collection === 'work' && project.hoverImage) paths.add(project.hoverImage.src);
    for (const block of project.blocks) {
      if (block.kind === 'image' && block.image) paths.add(block.image.src);
      if (block.kind === 'image' && block.secondImage?.image) paths.add(block.secondImage.image.src);
      if (block.kind === 'video' && block.src) paths.add(block.src);
      if (block.kind === 'video' && block.secondVideo?.src) paths.add(block.secondVideo.src);
    }
  }
  return [...paths].map((path) => path.match(mediaPattern)[1]);
}
async function atomicJson(file, value) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  await mkdir(join(file, '..'), { recursive: true });
  try { await writeFile(temporary, JSON.stringify(value, null, 2) + '\n'); await rename(temporary, file); }
  finally { await unlink(temporary).catch(() => {}); }
}
export function createStore(root) {
  const privateDir = join(root, '.cms'), uploads = join(privateDir, 'uploads');
  const draftPath = join(privateDir, 'draft.json'), publishedPath = join(root, 'content', 'published.json');
  const mediaDir = join(root, 'public', 'media');
  let queue = Promise.resolve();
  const serial = (action) => { const result = queue.then(action); queue = result.catch(() => {}); return result; };
  async function backup(file, name) {
    await mkdir(join(privateDir, 'backups'), { recursive: true });
    try { await copyFile(file, join(privateDir, 'backups', `${Date.now()}-${randomUUID()}-${name}.json`)); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  async function read() {
    let state;
    try { state = JSON.parse(await readFile(draftPath, 'utf8')); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      const content = validateContent(JSON.parse(await readFile(publishedPath, 'utf8')));
      state = { revision: createHash('sha256').update(JSON.stringify(content)).digest('hex'), content, savedAt: null };
    }
    return state;
  }
  async function checkRevision(revision) { const current = await read(); if (revision !== current.revision) throw new CmsError('Content changed in another editor. Reload the editor before saving again.', 409); return current; }
  async function checkMedia(content) {
    for (const name of referencedMedia(content)) {
      try { await stat(join(uploads, name)); } catch { try { await stat(join(mediaDir, name)); } catch { throw new CmsError(`Missing upload: ${name}`); } }
    }
  }
  async function media() {
    await mkdir(uploads, { recursive: true });
    const names = new Set([...(await readdir(uploads)), ...(await readdir(mediaDir).catch(() => []))]);
    return [...names].filter((name) => mediaPattern.test(`/media/${name}`)).map((name) => ({ src: `/media/${name}`, name: name.slice(37), kind: /\.(mp4|webm)$/i.test(name) ? 'video' : 'image' }));
  }
  return {
    root, privateDir, uploads, mediaDir, read, media,
    save: (content, revision) => serial(async () => {
      await checkRevision(revision);
      const validated = validateContent(content);
      await checkMedia(validated);
      await backup(draftPath, 'draft');
      const state = { revision: randomUUID(), content: validated, savedAt: new Date().toISOString() };
      await atomicJson(draftPath, state);
      return state;
    }),
    publish: (revision) => serial(async () => {
      const state = await checkRevision(revision);
      const validated = validateContent(state.content);
      const content = { ...validated, projects: validated.projects.filter((project) => project.visible).map((project) => ({
        ...project,
        blocks: project.blocks.map((block) => {
          // Keep temporarily hidden second images and videos in the draft only.
          if (block.kind === 'image' && block.columns !== 2) {
            const { secondImage, ...single } = block;
            return single;
          }
          if (block.kind === 'video' && block.columns !== 2) {
            const { secondVideo, ...single } = block;
            return single;
          }
          return block;
        }),
      })) };
      await checkMedia(content);
      await mkdir(mediaDir, { recursive: true });
      const names = referencedMedia(content);
      for (const name of names) {
        try { await copyFile(join(uploads, name), join(mediaDir, name)); }
        catch (error) { if (error.code !== 'ENOENT') throw error; await stat(join(mediaDir, name)); }
      }
      await backup(publishedPath, 'published');
      await atomicJson(publishedPath, content);
      // Keep older uploads privately, but never ship removed/draft-only media.
      for (const name of await readdir(mediaDir)) {
        if (mediaPattern.test(`/media/${name}`) && !names.includes(name)) {
          await copyFile(join(mediaDir, name), join(uploads, name));
          await unlink(join(mediaDir, name));
        }
      }
      return { publishedAt: new Date().toISOString(), count: content.projects.length };
    }),
    upload: async (bytes, originalName) => {
      const name = basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100);
      const extension = name.split('.').pop()?.toLowerCase();
      const png = bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
      const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
      const gif = /^GIF8[79]a$/.test(bytes.subarray(0, 6).toString());
      const webp = bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP';
      const iso = bytes.subarray(4, 8).toString() === 'ftyp';
      const avif = iso && /avif|avis/.test(bytes.subarray(8, 32).toString());
      const webm = bytes.subarray(0, 4).equals(Buffer.from([26,69,223,163]));
      assert(({ png, jpg: jpeg, jpeg, gif, webp, avif, mp4: iso && !avif, webm })[extension], 'Upload a PNG, JPEG, GIF, WebP, AVIF, MP4, or WebM file.');
      const storedName = `${randomUUID()}-${name}`;
      await mkdir(uploads, { recursive: true });
      await writeFile(join(uploads, storedName), bytes, { flag: 'wx' });
      return { src: `/media/${storedName}`, name, kind: ['mp4', 'webm'].includes(extension) ? 'video' : 'image' };
    },
  };
}
