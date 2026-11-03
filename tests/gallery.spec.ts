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
