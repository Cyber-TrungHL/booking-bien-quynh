import { db } from '@/database/db';
import type { ISODate, RoomInventory } from '@/types/models';
import { audit, BusinessError, type Actor } from './core';
import { nowISO } from '@/utils/date';
import { uid } from '@/utils/id';
import { slugify } from '@/utils/format';

/**
 * CATALOG SERVICE – CRUD dịch vụ cho Đối tác/Admin, có ghi nhật ký.
 * Dữ liệu booking lịch sử KHÔNG bị xoá khi ngừng kinh doanh dịch vụ (chỉ chuyển trạng thái inactive).
 */
export type CatalogTable =
  | 'properties'
  | 'propertyImages'
  | 'roomTypes'
  | 'rooms'
  | 'roomRates'
  | 'roomInventory'
  | 'restaurants'
  | 'restaurantTables'
  | 'menuCategories'
  | 'menuItems'
  | 'tours'
  | 'tourSchedules'
  | 'coupons'
  | 'addons'
  | 'destinations'
  | 'blogPosts'
  | 'banners';

const ENTITY_NAME: Record<CatalogTable, string> = {
  properties: 'Property',
  propertyImages: 'PropertyImage',
  roomTypes: 'RoomType',
  rooms: 'Room',
  roomRates: 'RoomRate',
  roomInventory: 'RoomInventory',
  restaurants: 'Restaurant',
  restaurantTables: 'RestaurantTable',
  menuCategories: 'MenuCategory',
  menuItems: 'MenuItem',
  tours: 'Tour',
  tourSchedules: 'TourSchedule',
  coupons: 'Coupon',
  addons: 'AddonService',
  destinations: 'Destination',
  blogPosts: 'BlogPost',
  banners: 'Banner',
};

type AnyRow = { id?: string; partnerId?: string | null; slug?: string; name?: string; title?: string; [k: string]: unknown };

/** Kiểm tra đối tác chỉ sửa dữ liệu thuộc về mình. */
async function assertOwnership(table: CatalogTable, row: AnyRow, actor: Actor) {
  if (actor.role === 'admin' || actor.role === 'staff') return;
  if (actor.role !== 'partner' || !actor.partnerId) throw new BusinessError('Bạn không có quyền chỉnh sửa.', 'FORBIDDEN');
  if (['destinations', 'blogPosts', 'banners', 'addons'].includes(table)) throw new BusinessError('Chỉ quản trị viên được sửa nội dung này.', 'FORBIDDEN');
  if ('partnerId' in row && row.partnerId !== undefined && row.partnerId !== actor.partnerId) throw new BusinessError('Dữ liệu không thuộc đối tác của bạn.', 'FORBIDDEN');
}

export async function saveEntity<T extends object>(table: CatalogTable, input: T, actor: Actor): Promise<T & { id: string }> {
  const data = input as AnyRow;
  await assertOwnership(table, data, actor);
  const t = db.table(table);
  const now = nowISO();
  const before = data.id ? ((await t.get(data.id)) as AnyRow | undefined) : undefined;
  if (before) await assertOwnership(table, before, actor);
  const row = { ...before, ...data } as AnyRow;
  if (!row.id) row.id = uid(table.slice(0, 4));
  if (['properties', 'restaurants', 'tours', 'destinations', 'blogPosts'].includes(table) && !row.slug)
    row.slug = `${slugify(String(row.name ?? row.title ?? row.id))}-${String(row.id).slice(-4)}`;
  if (row.slug) {
    const clash = await t.where('slug').equals(row.slug).first();
    if (clash && clash.id !== row.id) row.slug = `${row.slug}-${String(row.id).slice(-4)}`;
  }
  if (table === 'coupons' && typeof row.code === 'string') {
    const code = row.code.trim().toUpperCase();
    row.code = code;
    const clash = await db.coupons.where('code').equals(code).first();
    if (clash && clash.id !== row.id) throw new BusinessError('Mã voucher đã tồn tại.', 'DUPLICATE');
  }
  row.updatedAt = now;
  if (!before) {
    row.createdAt = now;
    row.createdBy = actor.id;
  }
  await t.put(row);
  await audit(actor, before ? `${table}.update` : `${table}.create`, ENTITY_NAME[table], row.id as string, before, row);
  return row as T & { id: string };
}

/** Xoá cứng chỉ cho dữ liệu phụ; dịch vụ chính dùng trạng thái inactive để giữ lịch sử booking. */
export async function deleteEntity(table: CatalogTable, id: string, actor: Actor): Promise<void> {
  const t = db.table(table);
  const before = (await t.get(id)) as AnyRow | undefined;
  if (!before) return;
  await assertOwnership(table, before, actor);
  if (['properties', 'restaurants', 'tours', 'roomTypes'].includes(table)) {
    await t.update(id, { status: 'inactive', updatedAt: nowISO() });
    await audit(actor, `${table}.deactivate`, ENTITY_NAME[table], id, before, { status: 'inactive' });
    return;
  }
  await t.delete(id);
  await audit(actor, `${table}.delete`, ENTITY_NAME[table], id, before, undefined);
}

/** Cập nhật tồn/giá theo ngày cho loại phòng (lịch phòng). */
export async function upsertInventory(
  roomTypeId: string,
  dates: ISODate[],
  patch: Partial<Pick<RoomInventory, 'blocked' | 'adjustment' | 'stopSell' | 'priceOverride' | 'note'>>,
  actor: Actor,
): Promise<void> {
  const rt = await db.roomTypes.get(roomTypeId);
  if (!rt) throw new BusinessError('Không tìm thấy loại phòng.', 'NOT_FOUND');
  if (actor.role === 'partner' && rt.partnerId !== actor.partnerId) throw new BusinessError('Không có quyền.', 'FORBIDDEN');
  const now = nowISO();
  await db.transaction('rw', db.roomInventory, db.auditLogs, async () => {
    for (const date of dates) {
      const existing = await db.roomInventory.where('[roomTypeId+date]').equals([roomTypeId, date]).first();
      const row: RoomInventory = {
        id: existing?.id ?? uid('inv'),
        roomTypeId,
        propertyId: rt.propertyId,
        date,
        blocked: existing?.blocked ?? 0,
        adjustment: existing?.adjustment ?? 0,
        stopSell: existing?.stopSell ?? false,
        priceOverride: existing?.priceOverride ?? null,
        note: existing?.note,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
        createdBy: existing?.createdBy ?? actor.id,
        ...patch,
      };
      await db.roomInventory.put(row);
    }
    await audit(actor, 'inventory.update', 'RoomInventory', roomTypeId, undefined, { dates, ...patch });
  });
}
