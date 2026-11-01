import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 921 } });

test('hover previews About, allows entering the panel, and pushes the homepage aside', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Nicole Sun', exact: true });
  const panel = page.locator('#about-panel');
  const originalTrigger = await trigger.boundingBox();
  await expect(panel).toBeHidden();
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.site-content')).toHaveCSS('margin-left', '433px');
  expect(await trigger.boundingBox()).toEqual(originalTrigger);
  await panel.locator('.about-bio').hover();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link')).toHaveAttribute('href', 'mailto:nsun0511@gmail.com');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/about-home-desktop.png' });
  await page.mouse.move(1400, 500);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.site-content')).toHaveCSS('margin-left', '0px');
});

test('click pins, a second click closes, and a fresh hover previews again', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Nicole Sun', exact: true });
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.move(1400, 500);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await trigger.click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#about-panel')).toBeHidden();
  expect(await trigger.evaluate((element) => element.matches(':hover'))).toBe(true);
  await page.mouse.move(1400, 500);
  await trigger.hover();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(trigger).toHaveAttribute('aria-pressed', 'false');
});

test('pinning survives home/project navigation and reload without losing the content offset', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Nicole Sun', exact: true });
  await trigger.click();
  await page.locator('.project-link').first().click();
  await expect(page).toHaveURL(/\/work\/risd-yearbook-2027-1$/);
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.site-content')).toHaveCSS('margin-left', '433px');
  const credits = await page.locator('.project-information').boundingBox();
  const gallery = await page.locator('.project-gallery').boundingBox();
  expect(credits?.x).toBe(433);
  expect(gallery?.x).toBe(774);
  expect(gallery?.width).toBe(606);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: 'test-results/about-project-desktop.png' });
  await page.reload();
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: '← back', exact: true }).click();
  await expect(page).toHaveURL('/');
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => window.scrollTo(0, 500));
  await expect.poll(async () => (await trigger.boundingBox())?.y).toBe(24.5);
  await trigger.click();
  await page.locator('.project-link').first().click();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('keyboard users can preview, pin, read links, and dismiss with Escape', async ({ page }) => {
  await page.goto('/');
  const trigger = page.getByRole('button', { name: 'Nicole Sun', exact: true });
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'nsun0511@gmail.com' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Work', exact: true })).toBeFocused();
});

test('both pages fit desktop and tablet viewports while About is pinned', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Nicole Sun', exact: true }).click();
  for (const width of [1440, 1280, 1100, 1024, 900, 768]) {
    await page.setViewportSize({ width, height: 921 });
    for (const path of ['/', '/work/risd-yearbook-2027-1']) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expect(page.getByRole('button', { name: 'Nicole Sun', exact: true })).toHaveAttribute('aria-pressed', 'true');
      if (width === 1024) {
        await page.screenshot({ path: `test-results/about-${path === '/' ? 'home' : 'project'}-tablet.png` });
      }
    }
  }
});

test('touch toggles without hover and reduced motion disables sliding', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1024, height: 921 }, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:5173/');
  const trigger = page.getByRole('button', { name: 'Nicole Sun', exact: true });
  await trigger.tap();
  await expect(trigger).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.site-content')).toHaveCSS('transition-duration', '0s');
  await trigger.tap();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await context.close();
});
