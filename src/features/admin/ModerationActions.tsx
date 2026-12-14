import { useState } from 'react';
import { CheckCircle2, EyeOff, Star, StarOff, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/form';
import { Badge } from '@/components/ui/primitives';
import { moderateService, setServiceFeatured } from '@/services/adminService';
import { useActor } from '@/stores/authStore';
import { MODERATION_LABEL } from '@/constants/labels';
import type { ModerationStatus, ServiceKind } from '@/types/models';
import { useRun } from './shared';

export const MOD_TONE: Record<ModerationStatus, 'neutral' | 'warning' | 'success' | 'danger'> = {
  draft: 'neutral',
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
  hidden: 'neutral',
};

export function ModerationBadge({ status }: { status: ModerationStatus }) {
  return (
    <Badge tone={MOD_TONE[status]} dot>
      {MODERATION_LABEL[status]}
    </Badge>
  );
}

/** Bộ nút kiểm duyệt dịch vụ: duyệt / từ chối / ẩn vi phạm / nổi bật. */
export function ModerationActions({ kind, id, moderation, featured }: { kind: ServiceKind; id: string; moderation: ModerationStatus; featured: boolean }) {
  const actor = useActor();
  const { busy, run } = useRun();
  const [reason, setReason] = useState('');
  return (
    <div className="space-y-2">
      <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do (khi từ chối / ẩn)" className="h-9" aria-label="Lý do kiểm duyệt" />
      <div className="flex flex-wrap gap-1.5">
        {moderation !== 'approved' && (
          <Button size="sm" variant="success" loading={busy} onClick={() => run(() => moderateService(kind, id, 'approved', actor, reason || undefined), 'Đã duyệt dịch vụ')}>
            <CheckCircle2 /> Duyệt
          </Button>
        )}
        {moderation === 'pending' && (
          <Button size="sm" variant="danger" loading={busy} onClick={() => (reason.trim() ? run(() => moderateService(kind, id, 'rejected', actor, reason), 'Đã từ chối') : run(async () => { throw new Error('Vui lòng nhập lý do từ chối.'); }))}>
            <XCircle /> Từ chối
          </Button>
        )}
        {moderation !== 'hidden' && moderation !== 'pending' && (
          <Button size="sm" variant="outline" loading={busy} onClick={() => run(() => moderateService(kind, id, 'hidden', actor, reason || 'Vi phạm quy định nội dung'), 'Đã ẩn dịch vụ vi phạm')}>
            <EyeOff /> Ẩn vi phạm
          </Button>
        )}
        <Button size="sm" variant="ghost" loading={busy} onClick={() => run(() => setServiceFeatured(kind, id, !featured, actor), featured ? 'Đã bỏ nổi bật' : 'Đã đặt nổi bật')}>
          {featured ? <StarOff /> : <Star />} {featured ? 'Bỏ nổi bật' : 'Nổi bật'}
        </Button>
      </div>
    </div>
  );
}
