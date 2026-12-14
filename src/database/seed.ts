import { db, ALL_TABLES, type TableName } from './db';
import { generateSeed, SEED_VERSION } from '@/data/seed/generate';
import { AMENITIES, DEFAULT_CMS, DEFAULT_SETTINGS } from '@/data/defaults';
import { DEMO_PASSWORD } from '@/constants/labels';
import { sha256 } from '@/utils/id';
import { todayISO, nowISO } from '@/utils/date';

let seeding: Promise<void> | null = null;

/** Khởi tạo dữ liệu demo nếu CSDL trống. Idempotent – an toàn khi gọi nhiều lần. */
export function ensureSeeded(): Promise<void> {
  if (!seeding) {
    seeding = (async () => {
      const meta = await db.meta.get('seedVersion');
      if (meta) return;
      await seedDatabase();
    })().catch((e) => {
      seeding = null;
      throw e;
    });
  }
  return seeding;
}

export async function seedDatabase(today = todayISO()): Promise<void> {
  const hash = await sha256(DEMO_PASSWORD);
  const data = generateSeed(today, hash);
  const now = nowISO();
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    await db.amenities.bulkPut(AMENITIES);
    await db.settings.put({ ...DEFAULT_SETTINGS, updatedAt: now });
    await db.cms.bulkPut(Object.entries(DEFAULT_CMS).map(([id, value]) => ({ id, value, updatedAt: now })));
    for (const [key, rows] of Object.entries(data)) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (db.table(key) as any).bulkPut(rows);
    }
    await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
    await db.meta.put({ key: 'seededAt', value: now });
    await db.meta.put({ key: 'seedToday', value: today });
  });
}

/** Reset Demo Data: xoá toàn bộ và tạo lại dữ liệu demo gốc. */
export async function resetDemoData(): Promise<void> {
  seeding = null;
  await seedDatabase();
  seeding = Promise.resolve();
}

export interface BackupFile {
  app: 'booking-bien-quynh';
  version: number;
  exportedAt: string;
  tables: Partial<Record<TableName, unknown[]>>;
}

export async function exportAllData(): Promise<BackupFile> {
  const tables: Partial<Record<TableName, unknown[]>> = {};
  for (const name of ALL_TABLES) tables[name] = await db.table(name).toArray();
  return { app: 'booking-bien-quynh', version: SEED_VERSION, exportedAt: nowISO(), tables };
}

export function validateBackup(data: unknown): data is BackupFile {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<BackupFile>;
  return d.app === 'booking-bien-quynh' && typeof d.tables === 'object' && d.tables !== null && Array.isArray(d.tables.users);
}

/** Import JSON: thay thế toàn bộ dữ liệu bằng file sao lưu. */
export async function importAllData(data: unknown): Promise<void> {
  if (!validateBackup(data)) throw new Error('File sao lưu không hợp lệ hoặc không phải của BOOKING BIỂN QUỲNH.');
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    for (const name of ALL_TABLES) {
      const rows = data.tables[name];
      if (Array.isArray(rows) && rows.length) await db.table(name).bulkPut(rows);
    }
    if (!(await db.meta.get('seedVersion'))) await db.meta.put({ key: 'seedVersion', value: SEED_VERSION });
  });
}
