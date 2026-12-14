import { db } from '@/database/db';
import type { ModerationStatus, PartnerStatus, RoleCode, ServiceKind } from '@/types/models';
import { audit, BusinessError, notify, type Actor } from './core';
import { recalcRating } from './bookingWorkflow';
import { nowISO } from '@/utils/date';

export async function setPartnerStatus(partnerId: string, status: PartnerStatus, actor: Actor, reason?: string) {
  const p = await db.partners.get(partnerId);
  if (!p) throw new BusinessError('Không tìm thấy đối tác.', 'NOT_FOUND');
  if (status === 'rejected' && !reason?.trim()) throw new BusinessError('Vui lòng nhập lý do từ chối.', 'REASON_REQUIRED');
  await db.partners.update(partnerId, { status, rejectReason: status === 'rejected' ? reason : null, updatedAt: nowISO() });
  if (p.ownerUserId)
    await notify({ userId: p.ownerUserId, audience: 'partner', partnerId, title: status === 'approved' ? 'Hồ sơ đối tác đã được phê duyệt' : status === 'rejected' ? 'Hồ sơ đối tác bị từ chối' : status === 'suspended' ? 'Tài khoản đối tác bị tạm khoá' : 'Cập nhật hồ sơ đối tác', message: reason ?? p.businessName, link: '/partner', type: 'partner' });
  await audit(actor, `partner.${status}`, 'Partner', partnerId, { status: p.status }, { status }, reason);
}

export async function setPartnerCommission(partnerId: string, rate: number, actor: Actor) {
  if (rate < 0 || rate > 0.5) throw new BusinessError('Tỷ lệ hoa hồng từ 0% đến 50%.', 'INVALID');
  const p = await db.partners.get(partnerId);
  await db.partners.update(partnerId, { commissionRate: rate, updatedAt: nowISO() });
  await audit(actor, 'partner.commission', 'Partner', partnerId, { commissionRate: p?.commissionRate }, { commissionRate: rate });
}

export async function setUserStatus(userId: string, status: 'active' | 'locked', actor: Actor) {
  if (userId === actor.id) throw new BusinessError('Không thể tự khoá tài khoản của mình.', 'INVALID');
  const u = await db.users.get(userId);
  await db.users.update(userId, { status, updatedAt: nowISO() });
  await audit(actor, status === 'locked' ? 'user.lock' : 'user.unlock', 'User', userId, { status: u?.status }, { status });
}

export async function setUserRole(userId: string, role: RoleCode, actor: Actor) {
  if (userId === actor.id) throw new BusinessError('Không thể tự đổi quyền của mình.', 'INVALID');
  const u = await db.users.get(userId);
  if (role === 'partner' && !u?.partnerId) throw new BusinessError('Tài khoản chưa gắn với hồ sơ đối tác.', 'INVALID');
  await db.users.update(userId, { role, updatedAt: nowISO() });
  await audit(actor, 'user.role', 'User', userId, { role: u?.role }, { role });
}

export async function moderateService(kind: ServiceKind, id: string, moderation: ModerationStatus, actor: Actor, reason?: string) {
  const table = kind === 'stay' ? db.properties : kind === 'restaurant' ? db.restaurants : db.tours;
  const row = await table.get(id);
  if (!row) throw new BusinessError('Không tìm thấy dịch vụ.', 'NOT_FOUND');
  await table.update(id, { moderation, updatedAt: nowISO() });
  await notify({ userId: null, audience: 'partner', partnerId: row.partnerId, title: `Kiểm duyệt: ${row.name}`, message: `${moderation === 'approved' ? 'Đã duyệt' : moderation === 'hidden' ? 'Đã bị ẩn' : moderation === 'rejected' ? 'Bị từ chối' : moderation}${reason ? ` – ${reason}` : ''}`, link: '/partner/properties', type: 'system' });
  await audit(actor, `service.${moderation}`, kind, id, { moderation: row.moderation }, { moderation }, reason);
}

export async function setServiceFeatured(kind: ServiceKind, id: string, featured: boolean, actor: Actor) {
  const table = kind === 'stay' ? db.properties : kind === 'restaurant' ? db.restaurants : db.tours;
  await table.update(id, { featured, updatedAt: nowISO() });
  await audit(actor, featured ? 'service.feature' : 'service.unfeature', kind, id);
}

export async function moderateReview(reviewId: string, status: 'published' | 'hidden', actor: Actor) {
  const r = await db.reviews.get(reviewId);
  if (!r) throw new BusinessError('Không tìm thấy đánh giá.', 'NOT_FOUND');
  await db.reviews.update(reviewId, { status, updatedAt: nowISO() });
  await recalcRating(r.serviceKind, r.serviceId);
  await audit(actor, `review.${status}`, 'Review', reviewId, { status: r.status }, { status });
}

export async function reportReview(reviewId: string, reason: string, actor: Actor) {
  if (!reason.trim()) throw new BusinessError('Vui lòng nhập lý do báo cáo.', 'REASON_REQUIRED');
  await db.reviews.update(reviewId, { status: 'reported', reportReason: reason, updatedAt: nowISO() });
  await notify({ userId: null, audience: 'admin', title: 'Đánh giá bị báo cáo', message: reason, link: '/admin/reviews', type: 'review' });
  await audit(actor, 'review.report', 'Review', reviewId, undefined, { reason });
}

export async function replyReview(reviewId: string, partnerId: string, content: string, actor: Actor) {
  if (content.trim().length < 5) throw new BusinessError('Nội dung phản hồi quá ngắn.', 'INVALID');
  const existing = await db.reviewReplies.where('reviewId').equals(reviewId).first();
  const now = nowISO();
  if (existing) await db.reviewReplies.update(existing.id, { content, updatedAt: now });
  else await db.reviewReplies.add({ id: `rr_${reviewId}`, reviewId, partnerId, content, createdAt: now, updatedAt: now });
  await audit(actor, 'review.reply', 'Review', reviewId, existing?.content, content);
}
