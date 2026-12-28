import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const { projects } = JSON.parse(readFileSync(new URL('../content/published.json', import.meta.url), 'utf8'));

test.use({ timezoneId: 'Asia/Kathmandu', viewport: { width: 1440, height: 921 } });

test('footer matches the design and clocks advance across a minute without reloading', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-01-15T23:59:00Z') });
  await page.clock.pauseAt(new Date('2026-01-15T23:59:30Z'));
  await page.goto('/missing');
  const footer = page.getByRole('contentinfo');
  await expect(footer.locator('p')).toHaveText(['6:59 PM for me', '5:44 AM for you']);
  await expect(footer.getByLabel('New York time')).toHaveAttribute('datetime', '2026-01-15T23:59:30.000Z');
  await page.clock.runFor(30_000);
  await expect(footer.locator('p')).toHaveText(['7:00 PM for me', '5:45 AM for you']);
  await page.evaluate(() => document.fonts.ready);
  const headerSize = await page.locator('.site-nav').evaluate(nav => getComputedStyle(nav).fontSize);
  await expect(footer).toHaveCSS('font-size', headerSize);
  await expect(footer).toHaveCSS('padding-left', '60px');
  await expect(footer).toHaveCSS('padding-right', '60px');
  const bounds = await footer.boundingBox();
  expect(bounds?.height).toBe(69);
  expect(bounds!.y + bounds!.height).toBe(921);
  await footer.screenshot({ path: 'test-results/footer-desktop.png' });
});

test('New York follows daylight saving while the visitor uses their browser timezone', async ({ page, browser }) => {
  await page.clock.setFixedTime(new Date('2026-03-08T06:59:00Z'));
  await page.goto('/missing');
  await expect(page.getByLabel('New York time')).toHaveText('1:59 AM');
  await expect(page.getByLabel('Your local time')).toHaveText('12:44 PM');
  await page.clock.setFixedTime(new Date('2026-03-08T07:00:00Z'));
  await page.reload();
  await expect(page.getByLabel('New York time')).toHaveText('3:00 AM');
  await expect(page.getByLabel('Your local time')).toHaveText('12:45 PM');

  const context = await browser.newContext({ timezoneId: 'America/Los_Angeles' });
  try {
    const visitor = await context.newPage();
    await visitor.clock.setFixedTime(new Date('2026-07-01T16:00:00Z'));
    await visitor.goto('http://127.0.0.1:5173/missing');
    await expect(visitor.getByLabel('New York time')).toHaveText('12:00 PM');
    await expect(visitor.getByLabel('Your local time')).toHaveText('9:00 AM');
  } finally {
    await context.close();
  }
});

test('every page has exactly one footer, including project details and missing pages', async ({ page }) => {
  const projectPaths = ['work', 'play'].map((collection) => {
    const project = projects.find((entry: { collection: string }) => entry.collection === collection);
    return `/${project.collection}/${project.slug}`;
  });
  for (const path of ['/', '/play', ...projectPaths, '/missing']) {
    await page.goto(path);
    const footer = page.getByRole('contentinfo');
    await expect(footer).toHaveCount(1);
    await expect(footer.locator('time')).toHaveCount(2);
    await expect(footer.getByLabel('New York time')).toHaveText(/^\d{1,2}:\d{2} (AM|PM)$/);
    await expect(footer.getByLabel('Your local time')).toHaveText(/^\d{1,2}:\d{2} (AM|PM)$/);
  }
});

test('footer fits narrow screens and the remaining width beside About', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-01-15T23:59:00Z'));
  await page.goto('/missing');
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 921 });
    for (const open of [false, true]) {
      if (open) await page.locator('.site-name').click();
      const footer = page.getByRole('contentinfo');
      // Check the footer independently of the existing expanded mobile header overflow.
      await expect.poll(() => footer.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        return bounds.left >= 0 && Math.round(bounds.right) <= innerWidth && element.scrollWidth <= element.clientWidth;
      })).toBe(true);
      if (width === 390 && !open) await footer.screenshot({ path: 'test-results/footer-mobile.png' });
      if (open) await page.keyboard.press('Escape');
    }
  }
});
