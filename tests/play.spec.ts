import { expect, test } from '@playwright/test';
import published from '../content/published.json' with { type: 'json' };

const visibleProjects = published.projects.filter(project => project.visible);
const playProjects = visibleProjects.filter(project => project.collection === 'play');

test.use({ viewport: { width: 1441, height: 921 } });

test('Play shows projects inline on the desktop grid', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Play', exact: true }).click();
  await expect(page).toHaveURL('/play');
  await expect(page).toHaveTitle('Nicole Sun — Play');
  await expect(page.getByRole('link', { name: 'Play', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.play-grid .project-card')).toHaveCount(playProjects.length);
  for (const [index, project] of playProjects.entries()) {
    const card = page.locator('.play-column').nth(index % 2).locator('.project-card').nth(Math.floor(index / 2));
    await expect(card.locator('.project-name')).toHaveCSS('font-size', '19.2px');
    const description = project.description?.trim() || project.blocks.find(block => block.kind === 'text' && block.text?.trim())?.text?.trim();
    const paragraph = card.locator('.play-description');
    if (description) {
      await expect(paragraph).toHaveText(description);
      await expect(paragraph).toHaveCSS('text-align', 'left');
      await expect(paragraph).toHaveCSS('font-size', '19.2px');
    } else {
      await expect(paragraph).toHaveCount(0);
    }
  }
  await expect(page.locator('.play-legend')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  const first = await page.locator('.play-grid .project-image').first().boundingBox();
  expect(first?.x).toBe(60);
  const caption = await page.locator('.play-grid .project-caption').first().boundingBox();
  expect(caption?.y).toBe(79);
  expect(first!.y - (caption!.y + caption!.height)).toBeCloseTo(10, 1);
  expect(first?.width).toBeCloseTo(642.5, 1);
  await expect(page.locator('.play-category-marker')).toHaveCount(0);
  await expect(page.locator('.play-grid').locator('a[href^="/play/"]')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/play-desktop.png' });
  await page.screenshot({ path: 'test-results/play-full.png', fullPage: true });
  await page.locator('.play-grid .project-name').first().click();
  await page.locator('.play-grid .project-image').first().click();
  await expect(page).toHaveURL('/play');
  await page.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page.locator('.project-grid .project-card')).toHaveCount(visibleProjects.filter(project => project.collection === 'work').length);
  expect(errors).toEqual([]);
});

test('Play galleries stay inline beside the pinned About panel', async ({ page }) => {
  await page.goto('/play');
  const trigger = page.locator('.site-name');
  await trigger.click();
  await page.mouse.move(1400, 500);
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.site-content')).toHaveCSS('margin-left', '433px');
  const columns = () => page.locator('.play-grid').evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  await expect.poll(columns).toBe(2);
  const first = await page.locator('.play-grid .project-image').first().boundingBox();
  expect(first?.x).toBe(441);
  expect(first?.width).toBeCloseTo(457, 1);
  await page.screenshot({ path: 'test-results/play-about.png' });
  await expect(page.locator('.play-grid').locator('a[href^="/play/"]')).toHaveCount(0);
  for (const width of [1280, 1100, 1024, 900, 768]) {
    await page.setViewportSize({ width, height: 921 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect.poll(columns).toBe(2);
  }
});

test('Play supports direct entry and narrower windows', async ({ page }) => {
  await page.goto('/play/');
  await expect(page.getByRole('link', { name: 'Play', exact: true })).toHaveAttribute('aria-current', 'page');
  for (const width of [1280, 1024, 900, 768, 600, 390]) {
    await page.setViewportSize({ width, height: 921 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const grid = page.locator('.play-grid');
    await expect.poll(() => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(width <= 480 ? 1 : 2);
    await expect(grid.locator('.play-column')).toHaveCount(width <= 699 ? 0 : 2);
    await expect(grid.locator('.project-card')).toHaveCount(playProjects.length);
    await expect(grid.locator('a[href^="/play/"]')).toHaveCount(0);
  }
  await page.goto(`/play/${playProjects[0].slug}`);
  await expect(page).toHaveURL('/play');
  await expect(page.locator('.play-grid')).toBeVisible();
  await page.goto('/play/missing');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('each Play column scrolls independently with Info closed or open', async ({ page }) => {
  const projects = Array.from({ length: 24 }, (_, index) => ({
    ...playProjects[0], id: `scroll-${index}`, slug: `scroll-${index}`, title: `Play study ${index}`,
    blocks: [], thumbnail: null, description: 'An inline project.',
  }));
  await page.route('**/api/content', route => route.fulfill({ json: { content: { ...published, projects } } }));
  await page.setViewportSize({ width: 1200, height: 600 });
  await page.goto('/play?cms-preview=1');
  const left = page.getByRole('list', { name: 'Play projects, column 1' });
  const right = page.getByRole('list', { name: 'Play projects, column 2' });
  await expect(left.getByRole('heading', { name: 'Play study 0', exact: true })).toBeVisible();

  for (const open of [false, true]) {
    if (open) await page.locator('.site-name').click();
    await left.evaluate(el => { el.scrollTop = 0; });
    await right.evaluate(el => { el.scrollTop = 0; });
    await left.hover();
    await page.mouse.wheel(0, 150);
    await expect.poll(() => left.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await right.evaluate(el => el.scrollTop)).toBe(0);
    const leftOffset = await left.evaluate(el => el.scrollTop);
    await right.focus();
    await right.press('PageDown');
    await expect.poll(() => right.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    expect(await left.evaluate(el => el.scrollTop)).toBe(leftOffset);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.getByRole('contentinfo')).toBeInViewport();
  }

  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 390, height: 600 });
  await expect(page.locator('.play-column')).toHaveCount(0);
  await page.mouse.move(180, 350);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});
