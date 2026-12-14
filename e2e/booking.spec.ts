import { expect, test } from '@playwright/test';
import { loginAs, open, openFirstStayAndPickRoom } from './helpers';

test('khách đặt phòng qua 9 bước với thanh toán mô phỏng thành công', async ({ page }) => {
  await loginAs(page, 'Khách du lịch');
  await openFirstStayAndPickRoom(page);
  await page.getByRole('button', { name: 'Đặt ngay' }).first().click();
  await expect(page).toHaveURL(/#\/checkout/);

  const next = page.getByRole('button', { name: /Tiếp tục/ });
  await next.click(); // 1 → 2
  await next.click(); // 2 → 3
  await next.click(); // 3 → 4 (thông tin khách đã điền sẵn từ tài khoản demo)
  await page.getByLabel('Mã khuyến mãi').fill('BIENXANH10');
  await page.getByRole('button', { name: /Áp dụng/ }).click();
  await next.click(); // 4 → 5
  await page.getByText('Tôi đã đọc và đồng ý').click();
  await next.click(); // 5 → 6
  await next.click(); // 6 → 7
  await expect(page.getByText('Môi trường thanh toán mô phỏng').first()).toBeVisible();
  await page.getByRole('button', { name: /Thanh toán \(mô phỏng\)/ }).click();

  await expect(page).toHaveURL(/#\/booking\/success/);
  await expect(page.getByRole('heading', { name: /thành công/ })).toBeVisible();
  await expect(page.getByText(/^BQ-/).first()).toBeVisible();
});

test('form khách hàng báo lỗi khi bỏ trống', async ({ page }) => {
  await openFirstStayAndPickRoom(page);
  await page.getByRole('button', { name: 'Đặt ngay' }).first().click();
  const next = page.getByRole('button', { name: /Tiếp tục/ });
  await next.click();
  await next.click();
  await next.click();
  await expect(page.getByText('Vui lòng nhập họ tên (ít nhất 2 ký tự)')).toBeVisible();
});

test('thêm vào giỏ hàng và hiển thị trong giỏ', async ({ page }) => {
  await openFirstStayAndPickRoom(page);
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
  await open(page, '/cart');
  await expect(page.getByRole('button', { name: 'Xoá khỏi giỏ' })).toHaveCount(1);
});
