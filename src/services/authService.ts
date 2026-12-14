import { db } from '@/database/db';
import type { Partner, ServiceKind, User } from '@/types/models';
import { audit, BusinessError, notify, getSettings, type Actor } from './core';
import { sha256, uid } from '@/utils/id';
import { nowISO } from '@/utils/date';

/**
 * AUTH DEMO – chỉ phục vụ trình diễn frontend, KHÔNG phải bảo mật thực tế.
 * Giai đoạn backend: thay bằng API đăng nhập (JWT/cookie) + băm mật khẩu phía server.
 */
export type SessionUser = Pick<User, 'id' | 'email' | 'fullName' | 'role' | 'partnerId' | 'phone' | 'avatarSeed'>;

export function toSession(u: User): SessionUser {
  return { id: u.id, email: u.email, fullName: u.fullName, role: u.role, partnerId: u.partnerId ?? null, phone: u.phone, avatarSeed: u.avatarSeed };
}

export function toActor(u: SessionUser | null): Actor {
  return u ? { id: u.id, name: u.fullName, role: u.role, partnerId: u.partnerId } : { id: null, name: 'Khách vãng lai', role: 'guest' };
}

export async function login(email: string, password: string): Promise<SessionUser> {
  const user = await db.users.where('email').equals(email.trim().toLowerCase()).first();
  if (!user) throw new BusinessError('Email hoặc mật khẩu không đúng.', 'AUTH_FAILED');
  if (user.passwordHash !== (await sha256(password))) throw new BusinessError('Email hoặc mật khẩu không đúng.', 'AUTH_FAILED');
  if (user.status === 'locked') throw new BusinessError('Tài khoản đã bị khoá. Vui lòng liên hệ quản trị viên.', 'LOCKED');
  if (user.role === 'partner' && user.partnerId) {
    const p = await db.partners.get(user.partnerId);
    if (p?.status === 'suspended') throw new BusinessError('Tài khoản đối tác đang bị tạm khoá.', 'LOCKED');
  }
  await db.users.update(user.id, { lastLoginAt: nowISO() });
  await audit({ id: user.id, name: user.fullName, role: user.role }, 'auth.login', 'User', user.id);
  return toSession(user);
}

export interface RegisterInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export async function registerCustomer(input: RegisterInput): Promise<SessionUser> {
  const email = input.email.trim().toLowerCase();
  if (await db.users.where('email').equals(email).first()) throw new BusinessError('Email đã được sử dụng.', 'DUPLICATE');
  const passwordHash = await sha256(input.password);
  const now = nowISO();
  const user: User = { id: uid('u'), email, passwordHash, fullName: input.fullName.trim(), phone: input.phone.trim(), role: 'customer', status: 'active', avatarSeed: Math.floor(Math.random() * 1000), createdAt: now, updatedAt: now, isDemo: false };
  await db.transaction('rw', db.users, db.customers, db.auditLogs, async () => {
    await db.users.add(user);
    await db.customers.add({ id: uid('c'), userId: user.id, fullName: user.fullName, email, phone: user.phone, city: '', loyaltyPoints: 0, status: 'active', createdAt: now, updatedAt: now });
    await audit({ id: user.id, name: user.fullName, role: 'customer' }, 'auth.register', 'User', user.id);
  });
  return toSession(user);
}

export interface PartnerRegisterInput extends RegisterInput {
  businessName: string;
  address: string;
  taxCode: string;
  serviceKinds: ServiceKind[];
  description: string;
}

export async function registerPartner(input: PartnerRegisterInput): Promise<SessionUser> {
  const email = input.email.trim().toLowerCase();
  if (await db.users.where('email').equals(email).first()) throw new BusinessError('Email đã được sử dụng.', 'DUPLICATE');
  if (!input.serviceKinds.length) throw new BusinessError('Chọn ít nhất 1 loại dịch vụ.', 'INVALID');
  const passwordHash = await sha256(input.password);
  const settings = await getSettings();
  const now = nowISO();
  const partnerId = uid('p');
  const user: User = { id: uid('u'), email, passwordHash, fullName: input.fullName.trim(), phone: input.phone.trim(), role: 'partner', status: 'active', partnerId, avatarSeed: Math.floor(Math.random() * 1000), createdAt: now, updatedAt: now, isDemo: false };
  const partner: Partner = { id: partnerId, ownerUserId: user.id, businessName: input.businessName.trim(), contactName: user.fullName, email, phone: user.phone, address: input.address, taxCode: input.taxCode, serviceKinds: input.serviceKinds, status: 'pending', commissionRate: settings.defaultCommissionRate, description: input.description, bankInfoMasked: '—', createdAt: now, updatedAt: now };
  await db.users.add(user);
  await db.partners.add(partner);
  await notify({ userId: null, audience: 'admin', title: 'Đối tác mới đăng ký', message: partner.businessName, link: '/admin/partners', type: 'partner' });
  await audit({ id: user.id, name: user.fullName, role: 'partner' }, 'partner.register', 'Partner', partnerId, undefined, { businessName: partner.businessName });
  return toSession(user);
}

export async function changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
  const user = await db.users.get(userId);
  if (!user) throw new BusinessError('Không tìm thấy tài khoản.', 'NOT_FOUND');
  if (user.passwordHash !== (await sha256(oldPassword))) throw new BusinessError('Mật khẩu hiện tại không đúng.', 'AUTH_FAILED');
  if (newPassword.length < 6) throw new BusinessError('Mật khẩu mới tối thiểu 6 ký tự.', 'INVALID');
  await db.users.update(userId, { passwordHash: await sha256(newPassword), updatedAt: nowISO() });
  await audit({ id: user.id, name: user.fullName, role: user.role }, 'auth.change_password', 'User', user.id);
}

export async function updateProfile(userId: string, patch: { fullName: string; phone: string; city?: string }): Promise<SessionUser> {
  const user = await db.users.get(userId);
  if (!user) throw new BusinessError('Không tìm thấy tài khoản.', 'NOT_FOUND');
  await db.users.update(userId, { fullName: patch.fullName, phone: patch.phone, updatedAt: nowISO() });
  const c = await db.customers.where('userId').equals(userId).first();
  if (c) await db.customers.update(c.id, { fullName: patch.fullName, phone: patch.phone, city: patch.city ?? c.city, updatedAt: nowISO() });
  await audit({ id: user.id, name: user.fullName, role: user.role }, 'user.update_profile', 'User', userId, { fullName: user.fullName, phone: user.phone }, patch);
  return toSession({ ...user, ...patch });
}
