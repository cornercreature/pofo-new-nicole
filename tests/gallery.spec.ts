import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const content = JSON.parse(readFileSync(new URL('../content/published.json', import.meta.url), 'utf8'));
const pixel = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l9sAAAAASUVORK5CYII=';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/content', (route) => route.fulfill({ json: { content: {
    ...content,
    projects: [{ id: 'gallery-test', slug: 'gallery-test', title: 'Scrolling gallery', collection: 'work', category: 'made', type: ['Digital'], year: '2026', client: 'Studio', team: '', description: 'Project information stays in place.', visible: true, thumbnail: null,
      blocks: [1, .5, 1, 2].map((ratio, index) => ({ id: `image-${index}`, kind: 'image', layout: 'custom', cropAspectRatio: ratio, image: { src: pixel, alt: `Gallery image ${index + 1}`, objectPosition: '50% 50%' } })),
    }],
  } } }));
});

test('desktop gallery scrolls independently and continued scrolling reaches the full-width footer', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 921 });
  await page.goto('/work/gallery-test?cms-preview=1');
  await expect(page.getByRole('heading', { name: 'Scrolling gallery' })).toBeVisible();
  const gallery = page.getByRole('region', { name: 'Project gallery', exact: true });
  const info = page.locator('.project-information');
  const original = (await info.boundingBox())!;
  await expect(gallery).toHaveCSS('overflow-y', 'auto');
  await gallery.hover();
  await page.mouse.wheel(0, 300);
  await expect.poll(() => gallery.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect((await info.boundingBox())!.y).toBe(original.y);
  const images = gallery.locator('.project-image');
  for (let index = 0; index < 4; index++) {
    const box = (await images.nth(index).boundingBox())!;
    expect(box.width / box.height).toBeCloseTo([1, .5, 1, 2][index], 2);
  }
  await gallery.evaluate((element) => { element.scrollTop = element.scrollHeight; });
  await page.mouse.wheel(0, 300);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await expect(page.getByRole('contentinfo')).toBeInViewport();
  expect((await info.boundingBox())!.y).toBe(original.y);
  expect((await page.getByRole('contentinfo').boundingBox())!.width).toBe(1440);
  await page.screenshot({ path: 'test-results/project-gallery-desktop.png' });
});

test('tablet gallery scrolls with or without About and mobile returns to normal page scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 921 });
  await page.goto('/work/gallery-test?cms-preview=1');
  const gallery = page.getByRole('region', { name: 'Project gallery', exact: true });
  await expect(gallery).toHaveCSS('overflow-y', 'auto');
  await page.locator('.site-name').click();
  await expect.poll(() => gallery.evaluate((element) => element.clientHeight)).toBeGreaterThan(100);
  await gallery.focus();
  await gallery.press('PageDown');
  await expect.poll(() => gallery.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 921 });
  await expect(gallery).toHaveCSS('overflow-y', 'visible');
  await expect.poll(() => gallery.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThan(2);
  await gallery.hover();
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: 'test-results/project-gallery-mobile.png' });
});

test('mixed single and paired rows use equal columns and stack in order on phones', async ({ page }) => {
  await page.route('**/api/content', async (route) => {
    const response = await route.fetch();
    const state = await response.json();
    state.content.projects = [{ ...content.projects[0], id: 'mixed-rows', slug: 'mixed-rows', collection: 'work', blocks: [
      { id: 'single', kind: 'image', layout: 'custom', cropAspectRatio: 4, image: { src: pixel, alt: 'Full width' } },
      { id: 'pair', kind: 'image', columns: 2, layout: 'custom', cropAspectRatio: 2, image: { src: pixel, alt: 'Left image' },
        secondImage: { image: { src: pixel, alt: 'Right image', objectPosition: '20% 80%' }, layout: 'custom', cropAspectRatio: 1 } },
      { id: 'text', kind: 'text', text: 'After the pair' },
    ] }];
    await route.fulfill({ json: state });
  });
  await page.setViewportSize({ width: 1440, height: 921 });
  await page.goto('/work/mixed-rows?cms-preview=1');
  const gallery = page.locator('.project-gallery');
  const row = gallery.locator('.project-image-row');
  const first = row.locator('.project-image').first();
  const second = row.locator('.project-image').last();
  await expect(row).toHaveCount(1);
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 921 });
    const full = (await gallery.locator(':scope > .project-image').boundingBox())!;
    const left = (await first.boundingBox())!, right = (await second.boundingBox())!;
    expect(left.y).toBe(right.y);
    expect(left.width).toBeCloseTo(right.width, 1);
    expect(left.width * 2 + 10).toBeCloseTo(full.width, 1);
    expect(right.x).toBeCloseTo(left.x + left.width + 10, 1);
    expect(left.width / left.height).toBeCloseTo(2, 2);
    expect(right.width / right.height).toBeCloseTo(1, 2);
  }
  await expect(second.locator('img')).toHaveCSS('object-position', '20% 80%');
  await page.setViewportSize({ width: 390, height: 921 });
  const full = (await gallery.locator(':scope > .project-image').boundingBox())!;
  const left = (await first.boundingBox())!, right = (await second.boundingBox())!;
  expect(left.width).toBe(full.width);
  expect(right.width).toBe(full.width);
  expect(right.x).toBe(left.x);
  expect(right.y).toBeCloseTo(left.y + left.height + 10, 1);
  expect((await gallery.locator('.project-description').boundingBox())!.y).toBeGreaterThan(right.y + right.height);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await page.screenshot({ path: 'test-results/project-gallery-mixed-mobile.png', fullPage: true });
});

test('text blocks keep their two columns when fields are empty or the viewport narrows', async ({ page }) => {
  const project = { ...content.projects[0], blocks: [
    { id: 'summary', kind: 'text', sectionHeader: 'Summary', heading: 'A title', text: 'First line.\nSecond line.' },
    { id: 'legacy', kind: 'text', text: 'Existing paragraph.' },
    { id: 'label', kind: 'text', sectionHeader: 'Credits', text: '' },
    { id: 'empty', kind: 'text', text: ' ' },
  ] };
  await page.route('**/api/content', route => route.fulfill({ json: { content: { ...content, projects: [project] } } }));
  await page.goto('/work/' + project.slug + '?cms-preview=1');
  const blocks = page.locator('.project-description');
  await expect(blocks).toHaveCount(3);
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 921 });
    const label = (await blocks.first().locator('.text-block-label').boundingBox())!;
    const heading = (await blocks.first().getByRole('heading').boundingBox())!;
    const legacy = (await blocks.nth(1).getByText('Existing paragraph.').boundingBox())!;
    expect(label.y).toBeCloseTo(heading.y, 1);
    expect(heading.x).toBeCloseTo(label.x + label.width, 1);
    expect(legacy.x).toBeCloseTo(heading.x, 1);
    expect(legacy.x + legacy.width).toBeLessThanOrEqual(width);
  }
  await expect(blocks.first()).toHaveCSS('color', 'rgb(0, 0, 0)');
  await page.getByRole('button', { name: 'Dark mode', exact: true }).click();
  await expect(blocks.first()).toHaveCSS('color', 'rgb(255, 255, 255)');
});
