import { expect, type Page } from '@playwright/test';

/** Mở route (HashRouter) và chờ preloader biến mất. */
export async function open(page: Page, path: string) {
  await page.goto(`/#${path}`);
  await expect(page.locator('[data-preloader]')).toHaveCount(0, { timeout: 30_000 });
}

export async function loginAs(page: Page, role: 'Khách du lịch' | 'Đối tác' | 'Quản trị viên') {
  await open(page, '/login');
  await page.getByRole('button', { name: role }).click();
  await expect(page).not.toHaveURL(/#\/login/);
}


/** Mở nơi lưu trú đầu tiên và chọn loại phòng đầu tiên còn trống. */
export async function openFirstStayAndPickRoom(page: Page) {
  await open(page, '/stays');
  await page.locator('a[href*="#/stays/"]').first().click();
  await expect(page).toHaveURL(/#\/stays\/.+/);
  await page.getByRole('button', { name: 'Chọn phòng' }).first().click();
}
