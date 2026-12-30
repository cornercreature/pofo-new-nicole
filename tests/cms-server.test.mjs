import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore, validateContent } from '../cms/store.mjs';
const seed = JSON.parse(await readFile(new URL('../content/published.json', import.meta.url), 'utf8'));
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=', 'base64');
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'portfolio-cms-'));
  await mkdir(join(root, 'content'));
  const content = structuredClone(seed);
  // Keep storage tests independent of media added to the real portfolio.
  for (const project of content.projects) {
    project.thumbnail = null;
    project.hoverImage = null;
    for (const block of project.blocks) {
      if (block.kind === 'image') {
        block.image = null;
        if (block.secondImage) block.secondImage.image = null;
      }
      if (block.kind === 'video') {
        block.src = '';
        if (block.secondVideo) block.secondVideo.src = '';
      }
    }
  }
  await writeFile(join(root, 'content/published.json'), JSON.stringify(content));
  t.after(() => rm(root, { recursive: true, force: true }));
  return { root, store: createStore(root), published: async () => JSON.parse(await readFile(join(root, 'content/published.json'), 'utf8')) };
}
test('draft save is durable, leaves publication unchanged, and rejects stale editors', async (t) => {
  const { root, store, published } = await fixture(t);
  const initial = await store.read();
  initial.content.projects[0].title = 'PRIVATE DRAFT TITLE';
  const next = await store.save(initial.content, initial.revision);
  assert.equal((await createStore(root).read()).content.projects[0].title, 'PRIVATE DRAFT TITLE');
  assert.notEqual((await published()).projects[0].title, 'PRIVATE DRAFT TITLE');
  await assert.rejects(store.save(initial.content, initial.revision), /another editor/);
  await assert.rejects(store.publish(initial.revision), /another editor/);
  await store.publish(next.revision);
  assert.equal((await published()).projects[0].title, 'PRIVATE DRAFT TITLE');
});
test('legacy and structured gallery text survives draft reload and publication', async (t) => {
  const { root, store, published } = await fixture(t);
  const initial = await store.read();
  const legacy = { id: 'old', kind: 'text', text: 'An existing paragraph.' };
  const structured = { id: 'new', kind: 'text', sectionHeader: 'Summary', heading: 'A title', text: 'One.\n\nTwo.' };
  initial.content.projects[0].blocks = [legacy, structured];
  const expected = [{ ...legacy, sectionHeader: '', heading: '' }, structured];
  const saved = await store.save(initial.content, initial.revision);
  assert.deepEqual((await createStore(root).read()).content.projects[0].blocks, expected);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].blocks, expected);
});

test('project descriptions support older content and persist through save and publication', async (t) => {
  const { root, store, published } = await fixture(t);
  const legacy = structuredClone(seed);
  delete legacy.projects[0].description;
  assert.equal(validateContent(legacy).projects[0].description, '');
  const initial = await store.read();
  const description = 'A project introduction.\n\nA second paragraph.';
  initial.content.projects[0].description = description;
  const saved = await store.save(initial.content, initial.revision);
  assert.equal((await createStore(root).read()).content.projects[0].description, description);
  assert.notEqual((await published()).projects[0].description, description);
  await store.publish(saved.revision);
  assert.equal((await published()).projects[0].description, description);
  legacy.projects[0].description = { invalid: true };
  assert.throws(() => validateContent(legacy), /Project description must be text/);
});
test('multiple types and year survive saving and publishing while legacy types still load', async (t) => {
  const legacy = structuredClone(seed);
  legacy.projects[0].type = 'Publication';
  delete legacy.projects[0].year;
  const normalized = validateContent(legacy).projects[0];
  assert.deepEqual(normalized.type, ['Publication']);
  assert.equal(normalized.year, '');
  legacy.projects[0].type = '';
  assert.deepEqual(validateContent(legacy).projects[0].type, []);
  const { root, store, published } = await fixture(t);
  const initial = await store.read();
  initial.content.projects[0].type = ['Digital', 'Identity'];
  initial.content.projects[0].year = '2026';
  const saved = await store.save(initial.content, initial.revision);
  const reloaded = (await createStore(root).read()).content.projects[0];
  assert.deepEqual(reloaded.type, ['Digital', 'Identity']);
  assert.equal(reloaded.year, '2026');
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].type, ['Digital', 'Identity']);
  assert.equal((await published()).projects[0].year, '2026');
  saved.content.projects[0].type = [];
  saved.content.projects[0].year = '';
  const cleared = await store.save(saved.content, saved.revision);
  assert.deepEqual(cleared.content.projects[0].type, []);
  assert.equal(cleared.content.projects[0].year, '');
  legacy.projects[0].type = ['Digital', 'Digital'];
  assert.deepEqual(validateContent(legacy).projects[0].type, ['Digital']);
  legacy.projects[0].type = ['Digital', 'Unknown'];
  assert.throws(() => validateContent(legacy), /valid project Types/);
  legacy.projects[0].type = [];
  legacy.projects[0].year = 2026;
  assert.throws(() => validateContent(legacy), /Year must be text/);
});
test('publishing copies only included media and removes unpublished media from public output', async (t) => {
  const { root, store, published } = await fixture(t);
  const publicUpload = await store.upload(png, 'published.png');
  const hiddenUpload = await store.upload(png, 'PRIVATE-DRAFT-IMAGE.png');
  const state = await store.read();
  state.content.projects[0].thumbnail = { src: publicUpload.src, alt: 'Public' };
  state.content.projects[1].visible = false;
  state.content.projects[1].title = 'PRIVATE HIDDEN PROJECT';
  state.content.projects[1].thumbnail = { src: hiddenUpload.src, alt: 'Private' };
  const saved = await store.save(state.content, state.revision);
  await store.publish(saved.revision);
  const publicMedia = await readdir(join(root, 'public/media'));
  assert.deepEqual(publicMedia, [publicUpload.src.slice(7)]);
  assert.equal((await published()).projects.some((item) => item.title === 'PRIVATE HIDDEN PROJECT'), false);
  saved.content.projects[0].thumbnail = null;
  const removed = await store.save(saved.content, saved.revision);
  await store.publish(removed.revision);
  assert.deepEqual(await readdir(join(root, 'public/media')), []);
  assert.equal((await store.media()).length, 2);
  assert.ok((await readdir(join(root, '.cms/backups'))).length >= 2);
});
test('validation rejects unsafe URLs, duplicate routes, missing files, and disguised uploads', async (t) => {
  const { store } = await fixture(t);
  const state = await store.read();
  const content = structuredClone(state.content);
  content.site.socials.push({ label: 'Unsafe link', url: 'javascript:alert(1)' });
  assert.throws(() => validateContent(content), /http/);
  content.site.socials.pop();
  content.projects[1].slug = content.projects[0].slug;
  assert.throws(() => validateContent(content), /Duplicate/);
  await assert.rejects(store.upload(Buffer.from('<script>alert(1)</script>'), 'fake.png'), /Upload a/);
  state.content.projects[0].thumbnail = { src: '/media/12345678-1234-1234-1234-123456789012-missing.png', alt: '' };
  await assert.rejects(store.save(state.content, state.revision), /Missing upload/);
  assert.equal((await store.read()).revision, state.revision);
});

test('video thumbnails save and publish as videos while image blocks remain images', async (t) => {
  const { store, published } = await fixture(t);
  const upload = await store.upload(Buffer.from([26, 69, 223, 163, 0, 0, 0, 0]), 'preview.webm');
  const state = await store.read();
  state.content.projects[0].thumbnail = { kind: 'video', src: upload.src, alt: 'Motion study', objectPosition: '20% 70%' };
  const saved = await store.save(state.content, state.revision);
  assert.deepEqual(saved.content.projects[0].thumbnail, state.content.projects[0].thumbnail);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].thumbnail, state.content.projects[0].thumbnail);
  assert.ok((await readdir(store.mediaDir)).includes(upload.src.slice(7)));
  const invalid = structuredClone(saved.content);
  invalid.projects[0].thumbnail = { ...invalid.projects[0].thumbnail, src: '/media/12345678-1234-1234-1234-123456789012-image.png' };
  assert.throws(() => validateContent(invalid), /MP4 or WebM/);
  invalid.projects[0].thumbnail = null;
  invalid.projects[0].blocks = [{ id: 'image-only', kind: 'image', layout: 'hero', image: state.content.projects[0].thumbnail }];
  assert.throws(() => validateContent(invalid), /image file/);
});

test('custom image crop height and focus persist, validate bounds, and reset to original proportions', async (t) => {
  const { store, published } = await fixture(t);
  const upload = await store.upload(png, 'custom-crop.png');
  const state = await store.read();
  const block = { id: 'custom-height', kind: 'image', image: { src: upload.src, alt: '', objectPosition: '25% 75%' }, layout: 'custom', cropAspectRatio: 1.2345 };
  state.content.projects[0].blocks = [block];
  const saved = await store.save(state.content, state.revision);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].blocks[0], block);
  for (const value of [0, -1, 9, null, '1.5', Infinity, NaN]) {
    state.content.projects[0].blocks[0].cropAspectRatio = value;
    assert.throws(() => validateContent(state.content), /Crop proportions/);
  }
  delete state.content.projects[0].blocks[0].cropAspectRatio;
  assert.throws(() => validateContent(state.content), /Choose a height/);
  saved.content.projects[0].blocks[0].layout = 'natural';
  const reset = await store.save(saved.content, saved.revision);
  assert.equal(reset.content.projects[0].blocks[0].cropAspectRatio, undefined);
});

test('optional Work hover images save, publish only when included, and remove cleanly', async (t) => {
  const { store, published } = await fixture(t);
  const hover = await store.upload(png, 'hover.png');
  const privateHover = await store.upload(png, 'private-hover.png');
  const state = await store.read();
  assert.equal(state.content.projects[0].hoverImage, null);
  state.content.projects[0].hoverImage = { src: hover.src, alt: 'Alternate view', objectPosition: '75% 25%' };
  state.content.projects[1].visible = false;
  state.content.projects[1].hoverImage = { src: privateHover.src, alt: '', objectPosition: '50% 50%' };
  const play = state.content.projects.find((project) => project.collection === 'play');
  play.hoverImage = { src: privateHover.src, alt: '', objectPosition: '50% 50%' };
  const saved = await store.save(state.content, state.revision);
  assert.deepEqual((await store.read()).content.projects[0].hoverImage, state.content.projects[0].hoverImage);
  assert.equal(saved.content.projects.find((project) => project.collection === 'play').hoverImage, null);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].hoverImage, state.content.projects[0].hoverImage);
  assert.deepEqual(await readdir(store.mediaDir), [hover.src.slice(7)]);
  const invalid = structuredClone(saved.content);
  invalid.projects[0].hoverImage = { kind: 'video', src: '/media/12345678-1234-1234-1234-123456789012-image.png', alt: '' };
  assert.throws(() => validateContent(invalid), /MP4 or WebM/);
  saved.content.projects[0].hoverImage = null;
  const removed = await store.save(saved.content, saved.revision);
  await store.publish(removed.revision);
  assert.deepEqual(await readdir(store.mediaDir), []);
  assert.equal((await published()).projects[0].hoverImage, null);
  assert.equal((await store.media()).length, 2);
});

test('Work hover videos retain their kind and crop through save and publication', async (t) => {
  const { store, published } = await fixture(t);
  const upload = await store.upload(Buffer.from([26, 69, 223, 163, 0, 0, 0, 0]), 'hover.webm');
  const state = await store.read();
  const hover = { kind: 'video', src: upload.src, alt: 'Motion preview', objectPosition: '20% 80%' };
  state.content.projects[0].hoverImage = hover;
  const saved = await store.save(state.content, state.revision);
  assert.deepEqual((await store.read()).content.projects[0].hoverImage, hover);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].hoverImage, hover);
  assert.deepEqual(await readdir(store.mediaDir), [upload.src.slice(7)]);
});

test('mixed image rows retain both crops and publish only the active images', async (t) => {
  const { root, store, published } = await fixture(t);
  const left = await store.upload(png, 'left.png');
  const right = await store.upload(png, 'right.png');
  const state = await store.read();
  const single = { id: 'single', kind: 'image', image: null, layout: 'natural' };
  const pair = { id: 'pair', kind: 'image', columns: 2,
    image: { src: left.src, alt: 'Left', objectPosition: '20% 50%' }, layout: 'custom', cropAspectRatio: 1.5,
    secondImage: { image: { src: right.src, alt: 'Right', objectPosition: '75% 25%' }, layout: 'custom', cropAspectRatio: .75 },
  };
  state.content.projects[0].blocks = [single, pair];
  const saved = await store.save(state.content, state.revision);
  assert.deepEqual((await createStore(root).read()).content.projects[0].blocks, [single, pair]);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].blocks, [single, pair]);
  assert.deepEqual((await readdir(store.mediaDir)).sort(), [left.src.slice(7), right.src.slice(7)].sort());

  saved.content.projects[0].blocks[1].columns = 1;
  const collapsed = await store.save(saved.content, saved.revision);
  await store.publish(collapsed.revision);
  assert.deepEqual((await store.read()).content.projects[0].blocks[1].secondImage, pair.secondImage);
  assert.equal((await published()).projects[0].blocks[1].secondImage, undefined);
  assert.deepEqual(await readdir(store.mediaDir), [left.src.slice(7)]);
  collapsed.content.projects[0].blocks[1].columns = 2;
  const restored = await store.save(collapsed.content, collapsed.revision);
  await store.publish(restored.revision);
  assert.deepEqual((await published()).projects[0].blocks[1], pair);

  for (const columns of [0, 3, '2', null]) {
    const invalid = structuredClone(saved.content);
    invalid.projects[0].blocks[1].columns = columns;
    assert.throws(() => validateContent(invalid), /1 or 2 images/);
  }
  const invalid = structuredClone(restored.content);
  invalid.projects[0].blocks[1].secondImage.cropAspectRatio = 0;
  assert.throws(() => validateContent(invalid), /Crop proportions/);
  invalid.projects[0].blocks[1].secondImage = { image: { src: '/media/12345678-1234-1234-1234-123456789012-missing.png', alt: '' }, layout: 'natural' };
  await assert.rejects(store.save(invalid, restored.revision), /Missing upload/);
  delete invalid.projects[0].blocks[1].secondImage;
  assert.throws(() => validateContent(invalid), /second image slot/);
});

test('video pairs save and publish both files while single rows retain the second video privately', async (t) => {
  const { root, store, published } = await fixture(t);
  const bytes = Buffer.from([26, 69, 223, 163, 0, 0, 0, 0]);
  const left = await store.upload(bytes, 'left.webm');
  const right = await store.upload(bytes, 'right.webm');
  const state = await store.read();
  // Older single-video blocks retain their existing shape.
  const single = { id: 'single', kind: 'video', src: '', title: '' };
  const pair = { id: 'pair', kind: 'video', columns: 2, src: left.src, title: 'Left clip', secondVideo: { src: right.src, title: 'Right clip' } };
  state.content.projects[0].blocks = [single, pair];
  const saved = await store.save(state.content, state.revision);
  assert.deepEqual((await createStore(root).read()).content.projects[0].blocks, [single, pair]);
  await store.publish(saved.revision);
  assert.deepEqual((await published()).projects[0].blocks, [single, pair]);
  assert.deepEqual((await readdir(store.mediaDir)).sort(), [left.src.slice(7), right.src.slice(7)].sort());

  saved.content.projects[0].blocks[1].columns = 1;
  const collapsed = await store.save(saved.content, saved.revision);
  await store.publish(collapsed.revision);
  assert.deepEqual((await store.read()).content.projects[0].blocks[1].secondVideo, pair.secondVideo);
  assert.equal((await published()).projects[0].blocks[1].secondVideo, undefined);
  assert.deepEqual(await readdir(store.mediaDir), [left.src.slice(7)]);
  collapsed.content.projects[0].blocks[1].columns = 2;
  const restored = await store.save(collapsed.content, collapsed.revision);
  await store.publish(restored.revision);
  assert.deepEqual((await published()).projects[0].blocks[1], pair);

  for (const columns of [0, 3, '2', null]) {
    const invalid = structuredClone(restored.content);
    invalid.projects[0].blocks[1].columns = columns;
    assert.throws(() => validateContent(invalid), /1 or 2 videos/);
  }
  const invalid = structuredClone(restored.content);
  invalid.projects[0].blocks[1].secondVideo.src = '/media/12345678-1234-1234-1234-123456789012-image.png';
  assert.throws(() => validateContent(invalid), /MP4 or WebM/);
  invalid.projects[0].blocks[1].secondVideo.src = '/media/12345678-1234-1234-1234-123456789012-missing.webm';
  await assert.rejects(store.save(invalid, restored.revision), /Missing upload/);
  delete invalid.projects[0].blocks[1].secondVideo;
  assert.throws(() => validateContent(invalid), /second video slot/);
});
