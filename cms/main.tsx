import { StrictMode, cloneElement, useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { resolveEmbed } from '../src/data/embed.js';
import { getProjectPath, getProjectTypes, isVideoMedia, projectTypes, type PortfolioContent, type Project, type SiteContent, type ContentBlock, type GalleryImage, type GalleryVideo, type ProjectImageData, type ProjectMediaData } from '../src/data/projects';
import { CropFocus } from './CropFocus';
import './styles.css';

type Media = { src: string; name: string; kind: 'image' | 'video' };
type SavedState = { revision: string; content: PortfolioContent; savedAt: string | null; media?: Media[] };
async function request<T>(path: string, method = 'GET', data?: unknown): Promise<T> {
  const response = await fetch(`/api/${path}`, { method, headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'X-CMS-Request': '1' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || 'The request failed.');
  return value;
}
function Field({ label, children, hint }: { label: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string }>; hint?: string }) {
  const id = useId();
  return <div className="field"><label htmlFor={id}>{label}</label>{cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}{hint && <small id={`${id}-hint`}>{hint}</small>}</div>;
}
function move<T>(items: T[], index: number, offset: number) {
  const next = [...items], target = index + offset;
  if (target < 0 || target >= items.length) return items;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function ImageChoices({ media, value, onChange, label }: {
  media: Media[]; value: string; onChange: (src: string) => void; label: string;
}) {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const id = useId();
  const images = media.filter(item => item.kind === 'image');
  if (!images.length) return null;

  return <div className="image-choices">
    <button type="button" ref={toggle} aria-label={`Browse images for ${label}`} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen(!open)}>Browse images</button>
    <div id={id} hidden={!open}>
      {open && <div className="image-choices-grid" role="group" aria-label={`Images for ${label}`}>
        {images.map(item => (
          <button type="button" key={item.src} aria-pressed={value === item.src} title={item.name} onClick={() => {
            onChange(item.src);
            setOpen(false);
            toggle.current?.focus();
          }}>
            <img src={item.src} alt="" loading="lazy" decoding="async" />
            <span>{item.name}</span>
          </button>
        ))}
      </div>}
    </div>
  </div>;
}

function Preview({ content, path, width }: { content: PortfolioContent; path: string; width: number }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const current = useRef(content);
  current.current = content;
  const [size, setSize] = useState({ width: 600, height: 800 });
  function send() { frame.current?.contentWindow?.postMessage({ type: 'cms:content', content: current.current }, location.origin); }
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize({ width: entry.contentRect.width, height: entry.contentRect.height }));
    if (surface.current) observer.observe(surface.current);
    const ready = (event: MessageEvent) => { if (event.origin === location.origin && event.source === frame.current?.contentWindow && event.data?.type === 'cms:ready') send(); };
    window.addEventListener('message', ready);
    return () => { observer.disconnect(); window.removeEventListener('message', ready); };
  }, []);
  useEffect(() => { const timer = setTimeout(send, 80); return () => clearTimeout(timer); }, [content]);
  const scale = Math.min(1, size.width / width);
  return <div ref={surface} className="preview-surface"><iframe ref={frame} title="Live portfolio preview" src={`${path}${path.includes('?') ? '&' : '?'}cms-preview=1`} onLoad={send} style={{ width, height: size.height / scale, transform: `scale(${scale})` }} /></div>;
}

function Editor() {
  const [saved, setSaved] = useState<SavedState | null>(null);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [media, setMedia] = useState<Media[]>([]);
  const [selection, setSelection] = useState('site');
  const [search, setSearch] = useState('');
  const [collection, setCollection] = useState<'work' | 'play'>('work');
  const [previewPath, setPreviewPath] = useState('/');
  const [previewWidth, setPreviewWidth] = useState(1440);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmPublish, setConfirmPublish] = useState(false);
  const [draggedBlock, setDraggedBlock] = useState<number | null>(null);
  const [draggedProject, setDraggedProject] = useState<string | null>(null);
  const [dropGap, setDropGap] = useState<number | null>(null);
  const canReorder = !busy && !uploads && !search;
  const dirty = !!content && !!saved && JSON.stringify(content) !== JSON.stringify(saved.content);
  const project = content?.projects.find((entry) => entry.id === selection);
  useEffect(() => {
    request<SavedState>('content').then((data) => { setSaved(data); setContent(data.content); setMedia(data.media || []); }).catch((error) => setError(error.message));
  }, []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirty || uploads) { event.preventDefault(); event.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, uploads]);
  function updateProject(change: Partial<Project>) {
    setContent((current) => current && { ...current, projects: current.projects.map((entry) => entry.id === selection ? { ...entry, ...change } : entry) });
  }
  function updateSite(change: Partial<SiteContent>) { setContent((current) => current && { ...current, site: { ...current.site, ...change } }); }
  function selectProject(entry: Project) { setSelection(entry.id); setPreviewPath(getProjectPath(entry)); setConfirmPublish(false); }
  function reorderProject(id: string, target: Project, after: boolean) {
    if (!canReorder || id === target.id) return;
    setContent(current => {
      if (!current) return current;
      const siblings = current.projects.filter(item => item.collection === target.collection);
      const source = siblings.find(item => item.id === id);
      const reordered = siblings.filter(item => item.id !== id);
      const targetIndex = reordered.findIndex(item => item.id === target.id);
      if (!source || targetIndex < 0) return current;
      reordered.splice(targetIndex + Number(after), 0, source);
      let cursor = 0;
      return { ...current, projects: current.projects.map(item => item.collection === target.collection ? reordered[cursor++] : item) };
    });
  }
  function endProjectDrag() {
    setDraggedProject(null);
    setDropGap(null);
  }
  function newProject() {
    if (busy || uploads) return;
    const id = crypto.randomUUID();
    const entry: Project = { id, slug: `new-project-${id.slice(0, 8)}`, title: 'Untitled project', collection, type: [], year: '', client: '', team: '', description: '', visible: false, thumbnail: null, blocks: [] };
    setContent((current) => current && { ...current, projects: [...current.projects, entry] });
    selectProject(entry);
  }
  function deleteProject(entry: Project) {
    if (busy || uploads) return;
    const name = entry.title.trim() || 'Untitled project';
    if (!window.confirm(`Delete “${name}” from the draft?`)) return;

    setContent(current => current && { ...current, projects: current.projects.filter(item => item.id !== entry.id) });
    setConfirmPublish(false);
    if (selection === entry.id) {
      setSelection('site');
      setPreviewPath(entry.collection === 'play' ? '/play' : '/');
    }
    setNotice(`Removed “${name}” from the draft. Save draft to keep this change.`);
  }
  async function save() {
    if (!content || !saved) return;
    setBusy(true); setError(''); setNotice('');
    try { const result = await request<SavedState>('content', 'PUT', { content, revision: saved.revision }); setSaved(result); setContent(result.content); setNotice('Draft saved. The public site has not changed.'); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  async function publish() {
    if (!saved || dirty) return;
    setBusy(true); setError('');
    try { const result = await request<{ count: number }>('publish', 'POST', { revision: saved.revision }); setNotice(`Published ${result.count} projects locally. Build and deploy when you’re ready to update the live website.`); setConfirmPublish(false); }
    catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }
  async function upload(file: File, onUploaded: (media: Media) => void) {
    if (file.size > 100 * 1024 * 1024) { setError('Choose a file smaller than 100 MB.'); return; }
    setUploads((count) => count + 1); setError('');
    try {
      const response = await fetch('/api/upload', { method: 'POST', headers: { 'X-CMS-Request': '1', 'X-File-Name': encodeURIComponent(file.name), 'Content-Type': file.type || 'application/octet-stream' }, body: file });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setMedia((items) => [...items, result]); onUploaded(result);
    } catch (error) { setError((error as Error).message); }
    finally { setUploads((count) => count - 1); }
  }
  function mediaPicker(kind: 'image' | 'video' | 'media', src: string, onChange: (src: string) => void, label: string, showPreview = true, uploadLabel = `Upload ${kind}`, emptyLabel = 'No file selected') {
    return <div className="media-picker">
      <Field label={label}><select value={src} onChange={(event) => onChange(event.target.value)}><option value="">{emptyLabel}</option>{media.filter((item) => kind === 'media' || item.kind === kind).map((item) => <option key={item.src} value={item.src}>{item.name}</option>)}</select></Field>
      {kind !== 'video' && <ImageChoices media={media} value={src} onChange={onChange} label={label} />}
      <Field label={uploadLabel} hint="Stored locally. Up to 100 MB per file."><input type="file" disabled={busy || uploads > 0} accept={kind === 'media' ? '.png,.jpg,.jpeg,.gif,.webp,.avif,.mp4,.webm' : kind === 'image' ? '.png,.jpg,.jpeg,.gif,.webp,.avif' : '.mp4,.webm'} onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file, (item) => onChange(item.src)); event.target.value = ''; }} /></Field>
      {src && showPreview && (kind === 'image' ? <img className="media-thumb" src={src} alt="Selected upload" /> : <video className="media-thumb" src={src} controls autoPlay muted loop playsInline preload="metadata" />)}
    </div>;
  }
  function imageEditor(value: ProjectImageData | null, onChange: (image: ProjectImageData | null) => void, label: string, aspectRatio?: number, onAspectRatioChange?: (ratio: number) => void) {
    return <>
      {mediaPicker('image', value?.src || '', (src) => onChange(src ? { src, alt: value?.alt || '', objectPosition: value?.objectPosition || '50% 50%' } : null), label, false)}
      {value && <>
        <CropFocus key={value.src} image={value} aspectRatio={aspectRatio} label={label} onChange={onChange} onAspectRatioChange={onAspectRatioChange} />
        <Field label="Image description" hint="Describe the image for screen readers."><input value={value.alt} onChange={(event) => onChange({ ...value, alt: event.target.value })} /></Field>
      </>}
    </>;
  }
  function cardMediaEditor(field: 'thumbnail' | 'hoverImage') {
    if (!project) return null;
    const value = project[field];
    const label = field === 'thumbnail' ? 'Thumbnail file' : 'Hover media file';
    return <>
      {mediaPicker('media', value?.src || '', (src) => updateProject({ [field]: src ? {
        src, alt: value?.alt || '', objectPosition: value?.objectPosition || '50% 50%',
        ...( /\.(mp4|webm)$/i.test(src) ? { kind: 'video' as const } : {}),
      } : null }), label, false, field === 'hoverImage' ? 'Upload hover media' : 'Upload media',
      field === 'thumbnail' && project.collection === 'play' ? 'No grid thumbnail' : undefined)}
      {value && <>
        <CropFocus image={value} aspectRatio={project.collection === 'play' ? 233 / 186 : 62 / 45} label={label} onChange={(media: ProjectMediaData) => updateProject({ [field]: media })} />
        <Field label={isVideoMedia(value) ? 'Video description' : 'Image description'} hint="Describe the preview for screen readers."><input value={value.alt} onChange={(event) => updateProject({ [field]: { ...value, alt: event.target.value } })} /></Field>
      </>}
    </>;
  }
  function addBlock(kind: ContentBlock['kind']) {
    if (!project) return;
    const id = crypto.randomUUID();
    const block: ContentBlock = kind === 'image' ? { id, kind, image: null, layout: 'natural' } : kind === 'text' ? { id, kind, sectionHeader: '', heading: '', text: '' } : kind === 'video' ? { id, kind, src: '', title: '' } : { id, kind, url: '', title: '' };
    updateProject({ blocks: [...project.blocks, block] });
  }
  function galleryImageEditor(value: GalleryImage, onChange: (image: GalleryImage) => void, second = false) {
    return <>
      {imageEditor(value.image, (image) => onChange({ ...value, image }), second ? 'Second image file' : 'Image file', value.layout === 'custom' ? value.cropAspectRatio : value.layout === 'natural' ? undefined : value.layout === 'hero' ? 982 / 636 : 982 / 123, (cropAspectRatio) => onChange({ ...value, layout: 'custom', cropAspectRatio }))}
      <Field label={second ? 'Second image layout' : 'Image layout'}><select value={value.layout} onChange={(event) => {
        const layout = event.target.value as GalleryImage['layout'];
        onChange({ ...value, layout, cropAspectRatio: layout === 'custom' ? value.cropAspectRatio ?? 982 / 636 : undefined });
      }}><option value="natural">Original proportions</option><option value="hero">Hero crop</option><option value="secondary">Wide crop</option><option value="custom">Custom height</option></select></Field>
    </>;
  }
  function galleryVideoEditor(value: GalleryVideo, onChange: (video: GalleryVideo) => void, second = false) {
    return <>
      {mediaPicker('video', value.src, (src) => onChange({ ...value, src }), second ? 'Second video file' : 'Video file', true, second ? 'Upload second video' : 'Upload video')}
      <Field label={second ? 'Second video title' : 'Video title'}><input value={value.title} onChange={(event) => onChange({ ...value, title: event.target.value })} /></Field>
    </>;
  }
  function blockEditor(block: ContentBlock, index: number) {
    if (!project) return null;
    const replace = (next: ContentBlock) => updateProject({ blocks: project.blocks.map((item) => item.id === block.id ? next : item) });
    return <section className="block-card" key={block.id} onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
      event.preventDefault();
      if (draggedBlock !== null && draggedBlock !== index) {
        const blocks = [...project.blocks], [entry] = blocks.splice(draggedBlock, 1); blocks.splice(index, 0, entry); updateProject({ blocks });
      }
      setDraggedBlock(null);
    }}>
      <div className="block-heading"><button className="drag-handle" draggable aria-label={`Drag block ${index + 1}`} onDragStart={(event) => { setDraggedBlock(index); event.dataTransfer.setData('text/plain', block.id); }} onDragEnd={() => setDraggedBlock(null)}>⠿</button><strong>{index + 1}. {block.kind}</strong><div className="row-actions"><button aria-label={`Move block ${index + 1} up`} disabled={index === 0} onClick={() => updateProject({ blocks: move(project.blocks, index, -1) })}>↑</button><button aria-label={`Move block ${index + 1} down`} disabled={index === project.blocks.length - 1} onClick={() => updateProject({ blocks: move(project.blocks, index, 1) })}>↓</button><button aria-label={`Remove block ${index + 1}`} onClick={() => { if (confirm('Remove this block from the draft?')) updateProject({ blocks: project.blocks.filter((entry) => entry.id !== block.id) }); }}>×</button></div></div>
      {block.kind === 'image' && <>
        <Field label="Images per row" hint="Two images share equal width and stack on phones. Switching to one keeps the second image in your draft."><select value={block.columns ?? 1} onChange={(event) => replace({ ...block, columns: Number(event.target.value) as 1 | 2, secondImage: block.secondImage ?? { image: null, layout: 'natural' } })}><option value={1}>1 image</option><option value={2}>2 images</option></select></Field>
        <fieldset className="row-media-editor"><legend>{block.columns === 2 ? 'First image' : 'Image'}</legend>{galleryImageEditor(block, (next) => replace({ ...block, ...next }))}</fieldset>
        {block.columns === 2 && <fieldset className="row-media-editor"><legend>Second image</legend>{galleryImageEditor(block.secondImage ?? { image: null, layout: 'natural' }, (secondImage) => replace({ ...block, secondImage }), true)}</fieldset>}
      </>}
      {block.kind === 'text' && <div className="text-block-editor">
        <Field label="Section header"><input value={block.sectionHeader ?? ''} onChange={event => replace({ ...block, sectionHeader: event.target.value })} /></Field>
        <div>
          <Field label="H"><input value={block.heading ?? ''} onChange={event => replace({ ...block, heading: event.target.value })} /></Field>
          <Field label="Paragraph"><textarea rows={5} value={block.text} onChange={event => replace({ ...block, text: event.target.value })} /></Field>
        </div>
      </div>}
      {block.kind === 'video' && <>
        <Field label="Videos per row" hint="Two videos share equal width and stack on phones. Switching to one keeps the second video in your draft."><select value={block.columns ?? 1} onChange={(event) => replace({ ...block, columns: Number(event.target.value) as 1 | 2, secondVideo: block.secondVideo ?? { src: '', title: '' } })}><option value={1}>1 video</option><option value={2}>2 videos</option></select></Field>
        <fieldset className="row-media-editor"><legend>{block.columns === 2 ? 'First video' : 'Video'}</legend>{galleryVideoEditor(block, (next) => replace({ ...block, ...next }))}</fieldset>
        {block.columns === 2 && <fieldset className="row-media-editor"><legend>Second video</legend>{galleryVideoEditor(block.secondVideo ?? { src: '', title: '' }, (secondVideo) => replace({ ...block, secondVideo }), true)}</fieldset>}
      </>}
      {block.kind === 'embed' && <><Field label="Embed URL" hint="Paste an HTTPS website, YouTube, or Vimeo link. Some websites block embedded views."><input type="url" value={block.url} onChange={(event) => replace({ ...block, url: event.target.value })} /></Field>{block.url && !resolveEmbed(block.url) && <p className="inline-error">Enter an HTTPS website URL or a valid YouTube or Vimeo video link.</p>}<Field label="Embed title"><input value={block.title} onChange={(event) => replace({ ...block, title: event.target.value })} /></Field></>}
    </section>;
  }
  if (!content || !saved) return <main className="loading"><h1>Portfolio studio</h1><p role="status">{error || 'Opening your content…'}</p>{error && <button onClick={() => location.reload()}>Retry</button>}</main>;
  const entries = content.projects.filter((entry) => entry.collection === collection);
  return <div className="cms-shell">
    <header className="cms-header"><div className="brand"><strong>{content.site.name}</strong><small>Content editor</small></div><div className="save-status" aria-live="polite"><span className={dirty ? 'status-dot dirty' : 'status-dot'} />{uploads ? 'Uploading…' : dirty ? 'Unsaved changes' : saved.savedAt ? 'Draft saved' : 'Published content loaded'}</div><div className="header-actions"><button disabled={busy || uploads > 0 || !dirty} onClick={() => void save()}>Save draft</button><button className="primary" disabled={busy || uploads > 0 || dirty} onClick={() => setConfirmPublish(true)}>Publish saved changes</button></div></header>
    {(error || notice) && <div className={`notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>{error || notice}<button aria-label="Dismiss message" onClick={() => { setError(''); setNotice(''); }}>×</button></div>}
    {confirmPublish && <div className="publish-confirm" role="region" aria-label="Confirm publication"><div><strong>Publish this saved draft locally?</strong><p>This updates site text and all {content.projects.filter((entry) => entry.visible).length} included projects. Hidden projects and their unused uploads stay private. Your live website changes only after deployment.</p></div><button onClick={() => setConfirmPublish(false)}>Cancel</button><button className="primary" disabled={busy} onClick={() => void publish()}>Confirm publish</button></div>}
    <div className="cms-workspace">
      <aside className="cms-sidebar"><button className={`site-settings ${selection === 'site' ? 'selected' : ''}`} onClick={() => { setSelection('site'); setPreviewPath('/'); }}>Site content <span>↗</span></button><div className="sidebar-heading"><h2>Projects</h2><button className="add-project" aria-label="Add project" onClick={newProject}>+</button></div><div className="collection-tabs"><button aria-pressed={collection === 'work'} onClick={() => setCollection('work')}>Work <span>{content.projects.filter((entry) => entry.collection === 'work').length}</span></button><button aria-pressed={collection === 'play'} onClick={() => setCollection('play')}>Play <span>{content.projects.filter((entry) => entry.collection === 'play').length}</span></button></div><input className="project-search" aria-label="Search projects" placeholder="Find a project…" value={search} onChange={(event) => setSearch(event.target.value)} /><ol className="editor-projects">{entries.filter((entry) => entry.title.toLowerCase().includes(search.toLowerCase())).map((entry) => {
        const index = entries.indexOf(entry);
        function isLowerHalf(event: React.DragEvent<HTMLLIElement>) {
          const bounds = event.currentTarget.getBoundingClientRect();
          return event.clientY >= bounds.top + bounds.height / 2;
        }
        return <li key={entry.id} className={entry.id === selection ? 'selected' : ''}
          data-drop={dropGap === index ? 'before' : dropGap === entries.length && index === entries.length - 1 ? 'after' : undefined}
          onDragOver={event => {
            if (!draggedProject || !canReorder) return;
            event.preventDefault();
            event.dataTransfer.dropEffect = 'move';
            setDropGap(index + Number(isLowerHalf(event)));
          }}
          onDragLeave={event => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropGap(null);
          }}
          onDrop={event => {
            if (!draggedProject) return;
            event.preventDefault();
            reorderProject(draggedProject, entry, isLowerHalf(event));
            endProjectDrag();
          }}>
          <button className="project-select" onClick={() => selectProject(entry)} draggable={canReorder}
            title={canReorder ? 'Drag to reorder' : undefined}
            onDragStart={event => {
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', entry.id);
              setDraggedProject(entry.id);
            }}
            onDragEnd={endProjectDrag}>
            <span className="project-number">{String(index + 1).padStart(2, '0')}</span>
            <span><strong>{entry.title}</strong><small>{entry.visible ? getProjectTypes(entry).join(', ') || 'Untyped' : 'Hidden draft'}</small></span>
          </button>
          <div className="project-actions">
            <button aria-label={`Move ${entry.title} up`} disabled={index === 0 || !canReorder} onClick={() => reorderProject(entry.id, entries[index - 1], false)}>↑</button>
            <button aria-label={`Move ${entry.title} down`} disabled={index === entries.length - 1 || !canReorder} onClick={() => reorderProject(entry.id, entries[index + 1], true)}>↓</button>
            <button className="row-delete" aria-label={`Delete ${entry.title.trim() || 'Untitled project'}`} disabled={busy || uploads > 0} onClick={() => deleteProject(entry)}>Delete</button>
          </div>
        </li>;
      })}</ol><p className="sidebar-note">Your content lives on this computer.<br />Save first. Publish when ready.</p></aside>
      <main className="editor-panel"><fieldset className="editor-fields" disabled={busy || uploads > 0}>
        {project ? <><div className="section-intro"><span className="eyebrow">{project.collection} / PROJECT</span><h1>{project.title}</h1><p>Information on the left. Your story on the right.</p></div>
          <section className="editor-section"><h2>Project information</h2><Field label="Project Name"><input value={project.title} onChange={(event) => updateProject({ title: event.target.value })} /></Field><div className="field-row"><Field label="Collection"><select value={project.collection} onChange={(event) => { const value = event.target.value as 'work' | 'play'; updateProject({ collection: value }); setCollection(value); setPreviewPath(getProjectPath({ ...project, collection: value })); }}><option value="work">Work</option><option value="play">Play</option></select></Field><Field label="Year"><input value={project.year ?? ''} placeholder="e.g. 2026" onChange={(event) => updateProject({ year: event.target.value })} /></Field></div>
          <fieldset className="type-options"><legend>Type</legend><p className="field-note">Select all that apply. Leave unchecked for no type.</p><div className="type-choices">{projectTypes.map((type) => <label key={type} className="checkbox-field"><input type="checkbox" checked={getProjectTypes(project).includes(type)} onChange={(event) => updateProject({ type: event.target.checked ? [...getProjectTypes(project), type] : getProjectTypes(project).filter((selected) => selected !== type) })} />{type}</label>)}</div></fieldset>
          <Field label="Client"><input value={project.client} onChange={(event) => updateProject({ client: event.target.value })} /></Field><Field label="Team"><textarea rows={3} value={project.team} onChange={(event) => updateProject({ team: event.target.value })} /></Field><Field label="Project description" hint={project.collection === 'play' ? 'Appears below the title on Play. If left blank, the first nonempty text block is used.' : 'Appears below the project type, above the back button.'}><textarea rows={6} value={project.description ?? ''} onChange={(event) => updateProject({ description: event.target.value })} /></Field><Field label="URL slug" hint={project.collection === 'work' ? 'Changing this changes the project link.' : undefined}><input value={project.slug} onChange={(event) => { updateProject({ slug: event.target.value }); setPreviewPath(getProjectPath({ ...project, slug: event.target.value })); }} /></Field><label className="checkbox-field"><input type="checkbox" checked={project.visible} onChange={(event) => updateProject({ visible: event.target.checked })} />Include this project in the next publish</label><p className="field-note">Empty information fields collapse on the website.</p></section>
          <section className="editor-section">
            <h2>Grid thumbnail</h2>
            <p className="field-note">{project.collection === 'play'
              ? 'Optional. Play shows this image or video when the gallery has no media.'
              : 'Image or MP4/WebM video. Videos loop silently on project cards. Separate from your project gallery.'}</p>
            {cardMediaEditor('thumbnail')}
          </section>
          {project.collection === 'work' && <section className="editor-section"><h2>Hover media</h2><p className="field-note">Optional image or MP4/WebM video. Replaces the thumbnail on hover or keyboard focus; videos play silently and loop. Touch screens keep the primary thumbnail. Choose “No file selected” to remove it.</p>{cardMediaEditor('hoverImage')}</section>}
          <section className="editor-section"><h2>Project content <span className="count">{project.blocks.length}</span></h2><p className="field-note">Each image or video block is a row with one or two images or videos. Drag the handles or use the arrows to reorder entire rows and other blocks.</p>{project.blocks.map(blockEditor)}<div className="add-blocks">{(['image', 'text', 'video', 'embed'] as const).map((kind) => <button key={kind} onClick={() => addBlock(kind)}>+ {kind}</button>)}</div></section>
          <button className="danger delete-project" onClick={() => deleteProject(project)}>Delete project</button>
        </> : <><div className="section-intro"><span className="eyebrow">YOUR PORTFOLIO</span><h1>Site content</h1><p>The words and links that connect everything.</p></div><section className="editor-section"><h2>About you</h2><Field label="Name"><input value={content.site.name} onChange={(event) => updateSite({ name: event.target.value })} /></Field><Field label="Expanded header name"><input value={content.site.expandedName} onChange={(event) => updateSite({ expandedName: event.target.value })} /></Field><Field label="Biography"><textarea rows={6} value={content.site.bio} onChange={(event) => updateSite({ bio: event.target.value })} /></Field><Field label="Email"><input type="email" value={content.site.email} onChange={(event) => updateSite({ email: event.target.value })} /></Field></section>
          <section className="editor-section"><h2>Social links</h2>{content.site.socials.map((social, index) => <div className="social-row" key={index}><Field label={`Link ${index + 1} label`}><input value={social.label} onChange={(event) => updateSite({ socials: content.site.socials.map((item, i) => i === index ? { ...item, label: event.target.value } : item) })} /></Field><Field label={`Link ${index + 1} URL`}><input type="url" placeholder="https://" value={social.url} onChange={(event) => updateSite({ socials: content.site.socials.map((item, i) => i === index ? { ...item, url: event.target.value } : item) })} /></Field><button aria-label={`Remove social link ${index + 1}`} onClick={() => updateSite({ socials: content.site.socials.filter((_, i) => i !== index) })}>×</button></div>)}<button onClick={() => updateSite({ socials: [...content.site.socials, { label: '', url: '' }] })}>+ Social link</button></section>
          <section className="editor-section"><h2>Navigation</h2>{([['workLabel', 'Work label'], ['playLabel', 'Play label']] as [keyof SiteContent, string][]).map(([key, label]) => <Field key={key} label={label}><input value={content.site[key] as string} onChange={(event) => updateSite({ [key]: event.target.value })} /></Field>)}</section></>}
      </fieldset></main>
      <aside className="preview-panel"><div className="preview-toolbar"><div><span className="eyebrow">LIVE PREVIEW</span><small>Includes unsaved edits</small></div><div className="preview-tools"><select aria-label="Preview page" value={previewPath} onChange={(event) => setPreviewPath(event.target.value)}><option value="/">Work grid</option><option value="/play">Play grid</option>{project?.collection === 'work' && <option value={getProjectPath(project)}>This project</option>}</select><select aria-label="Preview width" value={previewWidth} onChange={(event) => setPreviewWidth(Number(event.target.value))}><option value={1440}>Desktop</option><option value={1024}>Tablet</option><option value={390}>Mobile</option></select><a href={`${previewPath}?cms-preview=1`} target="_blank" rel="noreferrer" title="Opens the last saved draft">Open saved draft ↗</a></div></div><Preview content={content} path={previewPath} width={previewWidth} /></aside>
    </div>
  </div>;
}
createRoot(document.getElementById('root')!).render(<StrictMode><Editor /></StrictMode>);
