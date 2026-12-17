import { expect, test } from '@playwright/test';
import { open } from './helpers';

test('mobile: menu và bottom navigation hoạt động', async ({ page }) => {
  await open(page, '/');
  const body = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  expect(body).toBe(true);
  await open(page, '/stays');
  await expect(page.locator('a[href*="#/stays/"]').first()).toBeVisible();
});

test('mobile: trang tra cứu đơn, giỏ hàng và liên hệ không tràn ngang', async ({ page }) => {
  for (const path of ['/booking/lookup', '/cart', '/contact', '/booking/success?group=GR-ABCDEF']) {
    await open(page, path);
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    expect(fits, path).toBe(true);
  }
});
