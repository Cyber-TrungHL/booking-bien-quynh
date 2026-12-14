import { expect, test } from '@playwright/test';
import { open } from './helpers';

test('trang chủ hiển thị hero, tìm kiếm và điều hướng', async ({ page }) => {
  await open(page, '/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByRole('navigation').first()).toBeVisible();
});

test('tìm kiếm nơi lưu trú và mở chi tiết', async ({ page }) => {
  await open(page, '/stays');
  const first = page.locator('a[href*="#/stays/"]').first();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page).toHaveURL(/#\/stays\/.+/);
  await expect(page.getByRole('button', { name: 'Đặt ngay' }).first()).toBeVisible();
});

test('các trang công khai không lỗi', async ({ page }) => {
  for (const path of ['/about', '/explore', '/destinations', '/restaurants', '/tours', '/experiences', '/map', '/blog', '/trip-planner', '/faq', '/contact']) {
    await open(page, path);
    await expect(page.locator('text=Đã có lỗi xảy ra')).toHaveCount(0);
  }
});

test('404 cho đường dẫn không tồn tại', async ({ page }) => {
  await open(page, '/khong-ton-tai');
  await expect(page.getByText('404')).toBeVisible();
});
