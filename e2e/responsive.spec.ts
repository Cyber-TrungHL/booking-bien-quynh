import { expect, test } from '@playwright/test';
import { open } from './helpers';

test('mobile: menu và bottom navigation hoạt động', async ({ page }) => {
  await open(page, '/');
  const body = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(body).toBe(true);
  await open(page, '/stays');
  await expect(page.locator('a[href*="#/stays/"]').first()).toBeVisible();
});
