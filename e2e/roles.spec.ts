import { expect, test } from '@playwright/test';
import { loginAs, open } from './helpers';

test('chưa đăng nhập bị chuyển về trang đăng nhập khi vào khu vực bảo vệ', async ({ page }) => {
  await open(page, '/account');
  await expect(page).toHaveURL(/#\/login\?redirect=/);
  await open(page, '/admin');
  await expect(page).toHaveURL(/#\/login/);
});

test('đăng nhập sai báo lỗi', async ({ page }) => {
  await open(page, '/login');
  await page.getByLabel('Email').fill('customer@demo.local');
  await page.locator('input[autocomplete="current-password"]').fill('sai-mat-khau');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByText('Email hoặc mật khẩu không đúng.')).toBeVisible();
});

test('khách hàng không vào được trang quản trị', async ({ page }) => {
  await loginAs(page, 'Khách du lịch');
  await open(page, '/admin');
  await expect(page.getByText(/không có quyền/i).first()).toBeVisible();
});

test('đối tác vào dashboard', async ({ page }) => {
  await loginAs(page, 'Đối tác');
  await expect(page).toHaveURL(/#\/partner/);
});

test('quản trị viên vào dashboard và trang đối tác', async ({ page }) => {
  await loginAs(page, 'Quản trị viên');
  await expect(page).toHaveURL(/#\/admin/);
  await open(page, '/admin/partners');
  await expect(page.locator('text=Đã có lỗi xảy ra')).toHaveCount(0);
});
