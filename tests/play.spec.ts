import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1441, height: 921 } });

test('Play matches the desktop grid and links each card to its own detail page', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await page.getByRole('link', { name: 'Play', exact: true }).click();
  await expect(page).toHaveURL('/play');
  await expect(page).toHaveTitle('Nicole Sun — Play');
  await expect(page.getByRole('link', { name: 'Play', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.play-grid .project-card')).toHaveCount(25);
  await expect(page.locator('.play-grid .project-caption p')).toHaveCount(0);
  await expect(page.locator('.play-legend')).toHaveText('Things I madeThings I Like');
  await expect(page.locator('.play-legend button, .play-legend a')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  const first = await page.locator('.play-grid .project-image').first().boundingBox();
  expect(first?.x).toBe(60);
  expect(first?.y).toBe(112);
  expect(first?.width).toBeCloseTo(232.2, 1);
  expect(first?.height).toBeCloseTo(185.36, 1);
  const markerSizes = await page.locator('.play-category-marker').evaluateAll((markers) => markers.map((marker) => {
    const image = marker as HTMLImageElement;
    return { loaded: image.complete && image.naturalWidth > 0, width: image.getBoundingClientRect().width, height: image.getBoundingClientRect().height };
  }));
  expect(markerSizes.every(({ loaded, width, height }) => loaded && width === 12 && height === 12)).toBe(true);
  const links = await page.locator('.play-grid .project-link').evaluateAll((elements) => elements.map((element) => element.getAttribute('href')));
  expect(new Set(links).size).toBe(25);
  await page.screenshot({ path: 'test-results/play-desktop.png' });
  await page.screenshot({ path: 'test-results/play-full.png', fullPage: true });
  await page.locator('.play-grid .project-link').first().click();
  await expect(page).toHaveURL('/play/play-1');
  await expect(page.locator('.project-detail h1')).toHaveText('RISD YEARBOOK 2027');
  await page.reload();
  await expect(page.locator('.project-detail')).toBeVisible();
  await page.getByRole('link', { name: '← back', exact: true }).click();
  await expect(page).toHaveURL('/play');
  await page.getByRole('link', { name: 'Work', exact: true }).click();
  await expect(page.locator('.project-grid .project-card')).toHaveCount(9);
  expect(errors).toEqual([]);
});

test('Play reflows beside About and keeps the pin through detail navigation', async ({ page }) => {
  await page.goto('/play');
  const trigger = page.locator('.site-name');
  await trigger.click();
  await page.mouse.move(1400, 500);
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.site-content')).toHaveCSS('margin-left', '433px');
  const columns = () => page.locator('.play-grid').evaluate((grid) => getComputedStyle(grid).gridTemplateColumns.split(' ').length);
  await expect.poll(columns).toBe(4);
  await page.screenshot({ path: 'test-results/play-about.png' });
  await page.locator('.play-grid .project-link').first().click();
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: '← back', exact: true }).click();
  await expect(page).toHaveURL('/play');
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  for (const width of [1280, 1100, 1024, 900, 768]) {
    await page.setViewportSize({ width, height: 921 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const contentWidth = await page.locator('.play-page').evaluate((element) => element.clientWidth);
    const expectedColumns = contentWidth <= 480 ? 1 : contentWidth <= 750 ? 2 : contentWidth <= 1000 ? 3 : 4;
    await expect.poll(columns).toBe(expectedColumns);
  }
});

test('Play supports direct entry and narrower windows', async ({ page }) => {
  await page.goto('/play/');
  await expect(page.getByRole('link', { name: 'Play', exact: true })).toHaveAttribute('aria-current', 'page');
  for (const width of [1280, 1024, 900, 768, 600, 390]) {
    await page.setViewportSize({ width, height: 921 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  await page.goto('/play/missing');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});
