import { expect, test, type Page } from '@playwright/test';
import { open, openFirstStayAndPickRoom } from './helpers';

const GUEST = { name: 'Khách Vãng Lai', email: 'vanglai@demo.local', phone: '0987654321' };

/** Khách vãng lai đặt phòng bằng "Đặt ngay" và chọn kịch bản thanh toán mô phỏng. Trả về URL trang kết quả. */
async function guestBookStay(page: Page, scenario: 'Thành công' | 'Thanh toán một phần' | 'Đang chờ xử lý' | 'Thất bại') {
  await openFirstStayAndPickRoom(page);
  await page.getByRole('button', { name: 'Đặt ngay' }).first().click();
  await expect(page).toHaveURL(/#\/checkout/);
  const next = page.getByRole('button', { name: /Tiếp tục/ });
  await next.click(); // 1 → 2
  await next.click(); // 2 → 3
  await expect(page.getByText('Bạn đang đặt với tư cách khách vãng lai')).toBeVisible();
  await page.getByLabel('Họ và tên').fill(GUEST.name);
  await page.getByLabel('Email').fill(GUEST.email);
  await page.getByLabel('Số điện thoại').fill(GUEST.phone);
  await next.click(); // 3 → 4
  await next.click(); // 4 → 5
  await page.getByText('Tôi đã đọc và đồng ý').click();
  await next.click(); // 5 → 6
  await next.click(); // 6 → 7
  await page.getByText(scenario, { exact: true }).click();
  await page.getByRole('button', { name: /Thanh toán \(mô phỏng\)/ }).click();
  await expect(page).toHaveURL(/#\/booking\/success\?group=GR-/);
  return page.url();
}

test('khách vãng lai đặt cọc: tải lại, mở tab mới vẫn đúng; trình duyệt khác phải tra cứu bằng mã + email', async ({ page, context, browser }) => {
  const url = await guestBookStay(page, 'Thanh toán một phần');
  const heading = page.getByRole('heading', { level: 1, name: 'Đã đặt cọc thành công' });
  await expect(heading).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Lưu lại để mở lại đơn' })).toBeVisible();
  await expect(page.getByText(/không xuất hiện trong “Đơn của tôi”/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Đăng nhập để quản lý đơn' })).toHaveCount(0);
  const code = (await page.locator('[data-testid="booking-status"] .font-mono').first().innerText()).trim();
  expect(code).toMatch(/^BQ-/);

  // Tải lại trang: không còn state điều hướng
  await page.reload();
  await expect(heading).toBeVisible();
  await expect(page.getByRole('button', { name: /Thanh toán phần còn lại/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /In phiếu/ })).toBeVisible();

  // Mở link trong tab mới cùng trình duyệt
  const tab = await context.newPage();
  await tab.goto(url);
  await expect(tab.getByRole('heading', { level: 1, name: 'Đã đặt cọc thành công' })).toBeVisible({ timeout: 30_000 });
  await tab.close();

  // Trình duyệt khác (dữ liệu khác): chỉ có mã nhóm thì không thấy thông tin khách, cũng không thấy đơn
  const other = await browser.newContext();
  const stranger = await other.newPage();
  await stranger.goto(url);
  await expect(stranger.getByRole('heading', { name: 'Xem lại đơn đặt' })).toBeVisible({ timeout: 30_000 });
  await expect(stranger.getByText(GUEST.phone)).toHaveCount(0);
  await expect(stranger.getByText(/trình duyệt hiện tại/)).toBeVisible();
  await other.close();

  // Cùng trình duyệt, sau khi "ẩn" đơn: tra cứu bằng mã đơn + SĐT để mở lại
  await page.getByRole('button', { name: /Ẩn đơn trên trình duyệt này/ }).click();
  await expect(page.getByRole('heading', { name: 'Xem lại đơn đặt' })).toBeVisible();
  await open(page, '/booking/lookup');
  await page.getByLabel('Mã đơn hoặc mã nhóm').fill(code);
  await page.getByLabel(/Email hoặc số điện thoại/).fill('nguoi-khac@demo.local');
  await page.getByRole('button', { name: /Tra cứu đơn/ }).click();
  await expect(page.getByRole('alert')).toContainText('Không tìm thấy đơn');
  await page.getByLabel(/Email hoặc số điện thoại/).fill(GUEST.phone);
  await page.getByRole('button', { name: /Tra cứu đơn/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Đã đặt cọc thành công' })).toBeVisible();
});

for (const [scenario, title] of [
  ['Đang chờ xử lý', 'Thanh toán đang chờ xử lý'],
  ['Thất bại', 'Thanh toán thất bại'],
] as const) {
  test(`kết quả "${scenario}" giữ đúng sau khi tải lại và cho thanh toán lại`, async ({ page }) => {
    await guestBookStay(page, scenario);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
    await expect(page.getByText('Đối tác chưa xác nhận đơn.')).toBeVisible();
    await page.getByRole('button', { name: /Thanh toán lại/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: /Thanh toán \(mô phỏng\)/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: /Đặt dịch vụ thành công/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Thanh toán lại/ })).toHaveCount(0);
  });
}

test('giỏ hàng: tour hiển thị ngày giờ khởi hành thật và sửa được số vé', async ({ page }) => {
  await open(page, '/tours');
  await page.locator('a[href*="#/tours/"]').first().click();
  const slot = page.getByRole('radiogroup', { name: 'Lịch khởi hành' }).getByRole('radio', { disabled: false }).first();
  await slot.click();
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
  await open(page, '/cart');
  const item = page.getByTestId('cart-item');
  await expect(item.getByText(/Khởi hành \d{2}\/\d{2}\/\d{4} · \d{2}:\d{2}/)).toBeVisible();
  await expect(item.getByText(/^2 người lớn/)).toBeVisible();

  await page.getByRole('button', { name: 'Chỉnh sửa dịch vụ' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Tăng Người lớn' }).click();
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(item.getByText(/^3 người lớn/)).toBeVisible();

  // Luồng thanh toán cũng hiển thị ngày giờ thật
  await page.getByRole('button', { name: /Tiến hành đặt/ }).click();
  await expect(page.getByText(/Khởi hành \d{2}\/\d{2}\/\d{4} · \d{2}:\d{2}/).first()).toBeVisible();
});

test('giỏ hàng: lựa chọn vượt chỗ trống bị từ chối kèm lý do và giữ nguyên mục cũ', async ({ page }) => {
  await openFirstStayAndPickRoom(page);
  await page.getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
  await open(page, '/cart');
  const item = page.getByTestId('cart-item');
  await expect(item.getByText(/× 1/)).toBeVisible();
  const totalBefore = await item.locator('.tabular-nums').first().innerText();

  await page.getByRole('button', { name: 'Chỉnh sửa dịch vụ' }).click();
  const dialog = page.getByRole('dialog');
  for (let i = 0; i < 9; i++) await dialog.getByRole('button', { name: 'Tăng Số phòng' }).click();
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(dialog.getByRole('alert').last()).toContainText('Mục trong giỏ chưa bị thay đổi');
  await dialog.getByRole('button', { name: 'Huỷ' }).click();
  await expect(item.getByText(/× 1/)).toBeVisible();
  await expect(item.locator('.tabular-nums').first()).toHaveText(totalBefore);

  // Sửa hợp lệ thì lưu được
  await page.getByRole('button', { name: 'Chỉnh sửa dịch vụ' }).click();
  await dialog.getByRole('button', { name: 'Giảm Người lớn' }).click();
  await dialog.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(item.getByText(/1 người lớn/)).toBeVisible();
});

test('liên hệ: thông báo đúng là chỉ lưu trên trình duyệt, không hứa phản hồi', async ({ page }) => {
  await open(page, '/contact');
  await page.getByLabel('Họ tên').fill('Người Thử');
  await page.getByLabel('Email').fill('thu@demo.local');
  await page.getByLabel('Nội dung').fill('Tôi muốn hỏi về đặt phòng cuối tuần.');
  await page.getByRole('button', { name: /Lưu tin nhắn/ }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã lưu tin nhắn trên trình duyệt này' })).toBeVisible();
  await expect(page.getByText(/phản hồi sớm/)).toHaveCount(0);
});

test('lối vào "Tra cứu đơn" ở khu vực hỗ trợ', async ({ page }) => {
  await open(page, '/faq');
  await page.locator('footer').getByRole('link', { name: 'Tra cứu đơn' }).click();
  await expect(page).toHaveURL(/#\/booking\/lookup/);
  await expect(page.getByRole('heading', { level: 1, name: 'Tra cứu đơn' })).toBeVisible();
  await expect(page.getByText(/trình duyệt hiện tại/)).toBeVisible();
});

test('thanh tìm kiếm trang chủ: đổi loại dịch vụ thì đổi ô nhập; có trẻ em; tour lọc theo ngày và mang số khách sang chi tiết', async ({ page }) => {
  await open(page, '/');
  const bar = page.getByRole('search', { name: 'Tìm và đặt nhanh' });
  await expect(bar.getByText('Ngày trải nghiệm')).toBeVisible();
  await expect(bar.getByRole('button', { name: /Tìm trải nghiệm/ })).toBeVisible();

  await bar.getByRole('button', { name: 'Lưu trú' }).click();
  await expect(bar.getByLabel('Nhận phòng')).toBeVisible();
  await expect(bar.getByLabel('Trả phòng')).toBeVisible();
  await expect(bar.getByRole('button', { name: /Tìm chỗ ở/ })).toBeVisible();

  await bar.getByRole('button', { name: 'Tour', exact: true }).click();
  await expect(bar.getByLabel('Trả phòng')).toHaveCount(0);
  await expect(bar.getByText('Ngày khởi hành')).toBeVisible();
  await bar.getByRole('button', { name: 'Thêm trẻ em' }).click();
  await bar.getByRole('button', { name: /Tìm tour/ }).click();

  await expect(page).toHaveURL(/#\/tours\?date=\d{4}-\d{2}-\d{2}&adults=2&children=1/);
  const filter = page.getByTestId('tour-date-filter');
  await expect(filter).toContainText('2 người lớn, 1 trẻ em');
  const card = page.locator('a[href*="#/tours/"]').first();
  await expect(card).toHaveAttribute('href', /\?date=.*&adults=2&children=1/);
  await card.click();
  await expect(page.getByRole('radiogroup', { name: 'Lịch khởi hành' }).getByRole('radio', { checked: true })).toHaveCount(1);
  await expect(page.getByText(/^Khởi hành/).first()).toBeVisible();
  // Số trẻ em mang sang = 1 nên nút giảm đang bật
  await expect(page.getByRole('button', { name: 'Giảm Trẻ em' })).toBeEnabled();
});

test('thanh tìm kiếm trang chủ: lưu trú chuyển đủ ngày và số trẻ em', async ({ page }) => {
  await open(page, '/');
  const bar = page.getByRole('search', { name: 'Tìm và đặt nhanh' });
  await bar.getByRole('button', { name: 'Lưu trú' }).click();
  await bar.getByRole('button', { name: 'Thêm trẻ em' }).click();
  await bar.getByRole('button', { name: 'Thêm trẻ em' }).click();
  await bar.getByRole('button', { name: /Tìm chỗ ở/ }).click();
  await expect(page).toHaveURL(/#\/stays\?checkIn=.*&checkOut=.*&adults=2&children=2/);
});
