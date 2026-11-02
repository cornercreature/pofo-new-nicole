import { expect, test } from '@playwright/test';

test('homepage matches desktop geometry and opens the project detail', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 921 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Selected work by Nicole Sun');
  await expect(page.locator('.project-card')).toHaveCount(9);
  const first = await page.locator('.project-image').first().boundingBox();
  expect(first?.x).toBe(60);
  expect(first?.y).toBe(79);
  expect(first?.width).toBeCloseTo(426.133, 1);
  expect(first?.height).toBeCloseTo(309.29, 1);
  const secondRow = await page.locator('.project-image').nth(3).boundingBox();
  expect(secondRow?.y).toBeCloseTo(473.09, 0);
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('navigation')).toHaveText('WorkPlayWeb Portal');
  await page.screenshot({ path: 'test-results/home-desktop.png' });
  await page.screenshot({ path: 'test-results/home-full.png', fullPage: true });
  await page.locator('.project-link').first().click();
  await expect(page).toHaveURL(/\/work\/risd-yearbook-2027-1$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('RISD YEARBOOK 2027');
  await expect(page.getByRole('banner')).toHaveCount(1);
  await expect(page.getByRole('navigation')).toHaveText('WorkPlayWeb Portal');
  await page.screenshot({ path: 'test-results/project-desktop.png' });
  await page.getByRole('link', { name: '← back', exact: true }).click();
  await expect(page).toHaveURL('/');
  expect(errors).toEqual([]);
});

test('desktop and tablet layouts stay within the viewport', async ({ page }) => {
  for (const width of [1920, 1280, 1100, 1024, 768]) {
    await page.setViewportSize({ width, height: 921 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const dimensions = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
      columns: getComputedStyle(document.querySelector('.project-grid')!).gridTemplateColumns.split(' ').length,
    }));
    expect(dimensions.scroll).toBe(dimensions.viewport);
    expect(dimensions.columns).toBe(width < 1100 ? 2 : 3);
    if (width === 1024) await page.screenshot({ path: 'test-results/home-tablet.png' });
  }
});
